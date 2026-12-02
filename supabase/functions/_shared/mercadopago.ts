import type { SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/mercadopago";
export const PUBLISHED_ORIGIN = "https://playprooficialappgestaodecarreirapramusicos.lovable.app";
const ALLOWED_HOSTS = new Set(["playprooficialappgestaodecarreirapramusicos.lovable.app", "playpro.com", "www.playpro.com"]);

export async function mercadopago(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const KEY = Deno.env.get("MERCADOPAGO_CONNECTION_KEY");
  if (!LOVABLE_API_KEY || !KEY) throw new Error("Mercado Pago não está configurado");
  const res = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "X-Connection-Api-Key": KEY,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(`Mercado Pago ${path} failed [${res.status}]: ${text}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/** Origem segura para back_urls: só https em host próprio do app; senão o endereço publicado. */
export function safeOrigin(candidate: string | null | undefined): string {
  try {
    if (!candidate) return PUBLISHED_ORIGIN;
    const u = new URL(candidate);
    if (u.protocol === "https:" && ALLOWED_HOSTS.has(u.host)) return u.origin;
  } catch { /* ignore */ }
  return PUBLISHED_ORIGIN;
}

function expiryFrom(period: string | null, start: Date): string | null {
  if (period !== "month" && period !== "year") return null;
  const d = new Date(start);
  if (period === "month") d.setMonth(d.getMonth() + 1); else d.setFullYear(d.getFullYear() + 1);
  return d.toISOString();
}

async function grantAccess(admin: SupabaseClient, order: Record<string, unknown>) {
  let userId = order.user_id as string | null;
  if (!userId) {
    const { data } = await admin.from("profiles").select("id").ilike("email", String(order.email)).maybeSingle();
    userId = (data as { id?: string } | null)?.id ?? null;
    if (!userId) return; // conta ainda não criada: handle_new_user ativa ao cadastrar com este e-mail
    await admin.from("mp_payments").update({ user_id: userId, claimed_at: new Date().toISOString() }).eq("id", order.id);
  }
  const { data: prof } = await admin.from("profiles").select("status, plan_expires_at").eq("id", userId).maybeSingle();
  const p = prof as { status?: string; plan_expires_at?: string | null } | null;
  const period = (order.period as string | null) ?? null;
  let expires: string | null = null;
  if (period) {
    const current = p?.status === "active" && p.plan_expires_at ? new Date(p.plan_expires_at) : null;
    if (p?.status === "active" && p && !p.plan_expires_at) return; // já vitalício
    const start = current && current.getTime() > Date.now() ? current : new Date();
    expires = expiryFrom(period, start);
  }
  const { error } = await admin.from("profiles").update({
    status: "active", plan_type: order.plan_type, plan: order.plan_label, plan_expires_at: expires,
  }).eq("id", userId);
  if (error) throw new Error(`Falha ao liberar acesso: ${error.message}`);
}

/** Confirma um pagamento consultando o Mercado Pago. Idempotente: só libera acesso quando muda a linha. */
export async function confirmPayment(admin: SupabaseClient, paymentId: string): Promise<string> {
  let payment: Record<string, any>;
  try {
    payment = await mercadopago(`v1/payments/${paymentId}`);
  } catch (e) {
    if ((e as { status?: number }).status === 404) return "unknown";
    throw e;
  }
  const ref = String(payment.external_reference ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(ref)) return "no_order";
  const { data: order } = await admin.from("mp_payments").select("*").eq("id", ref).maybeSingle();
  if (!order) return "no_order";
  const o = order as Record<string, unknown>;
  const status = String(payment.status);

  if (status === "approved") {
    const paid = Number(payment.transaction_details?.total_paid_amount ?? payment.transaction_amount);
    const expected = Number(o.amount_cents) / 100;
    if (payment.currency_id !== "BRL" || Math.abs(Number(payment.transaction_amount) - expected) > 0.009 && Math.abs(paid - expected) > 0.009) {
      console.error("[mp] valor divergente", paymentId, payment.transaction_amount, expected);
      return "mismatch";
    }
    const { data: changed, error } = await admin.from("mp_payments")
      .update({ status: "approved", mp_payment_id: paymentId, status_detail: payment.status_detail ?? null, paid_at: payment.date_approved ?? new Date().toISOString() })
      .eq("id", ref).eq("status", "pending").select("*");
    if (error) throw new Error(error.message);
    if (changed && changed.length) {
      await grantAccess(admin, changed[0] as Record<string, unknown>);
      if (o.coupon_code) await admin.rpc("record_coupon_use", { p_code: String(o.coupon_code) });
    }
    return "approved";
  }
  if ((status === "refunded" || status === "charged_back") && o.mp_payment_id === paymentId) {
    const { data: changed } = await admin.from("mp_payments").update({ status }).eq("id", ref).eq("status", "approved").select("user_id");
    const uid = (changed?.[0] as { user_id?: string } | undefined)?.user_id;
    if (uid) await admin.from("profiles").update({ status: "canceled" }).eq("id", uid);
    return status;
  }
  if (o.status === "pending" && (status === "rejected" || status === "cancelled")) {
    await admin.from("mp_payments").update({ status_detail: `${status}:${payment.status_detail ?? ""}` }).eq("id", ref).eq("status", "pending");
  }
  return status;
}
