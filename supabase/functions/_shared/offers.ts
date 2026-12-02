// Ofertas e cupons lidos do banco (sem SDK de pagamento): o navegador nunca define o preço.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

export function getAdminClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ausentes");
  return createClient(url, key, { auth: { persistSession: false } });
}

export function getPublicClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  return createClient(url, key, { auth: { persistSession: false } });
}

export type Offer = {
  key: string; label: string; description: string | null; mode: "payment" | "subscription";
  interval: string | null; priceCents: number; currency: string; planType: string; planLabel: string; highlight: boolean;
};

export function mapOffer(row: Record<string, unknown>): Offer {
  return {
    key: String(row.key), label: String(row.label),
    description: row.description == null ? null : String(row.description),
    mode: row.mode === "subscription" ? "subscription" : "payment",
    interval: row.interval == null ? null : String(row.interval),
    priceCents: Number(row.price_cents), currency: String(row.currency ?? "brl"),
    planType: String(row.plan_type), planLabel: String(row.plan_label ?? "free"), highlight: Boolean(row.highlight),
  };
}

export async function listOffers(admin: SupabaseClient): Promise<Offer[]> {
  const { data, error } = await admin.from("stripe_offers").select("*").eq("active", true).order("sort_order");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapOffer(r as Record<string, unknown>));
}

export async function loadOffer(admin: SupabaseClient, key: string): Promise<Offer | null> {
  const { data, error } = await admin.from("stripe_offers").select("*").eq("key", key).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapOffer(data as Record<string, unknown>) : null;
}

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export type CouponCheck = { ok: boolean; reason: string; code: string | null; affiliate: string | null; discountCents: number; totalCents: number };

export async function checkCoupon(admin: SupabaseClient, offer: Offer, raw: string): Promise<CouponCheck> {
  const code = normalizeCouponCode(raw);
  const base: CouponCheck = { ok: false, reason: "", code: null, affiliate: null, discountCents: 0, totalCents: offer.priceCents };
  if (!code) return { ...base, reason: "Informe um cupom." };
  const { data } = await admin.from("stripe_coupons").select("*").eq("code", code).maybeSingle();
  const c = data as Record<string, unknown> | null;
  if (!c) return { ...base, reason: "Cupom inválido ou não cadastrado." };
  if (c.active !== true) return { ...base, reason: "Este cupom está desativado." };
  if (c.max_uses != null && Number(c.used_count ?? 0) >= Number(c.max_uses)) return { ...base, reason: "Este cupom atingiu o limite de usos." };
  if (c.offer_key && c.offer_key !== offer.key) return { ...base, reason: "Este cupom não vale para a oferta escolhida." };
  const discountCents = Math.min(Number(c.discount_cents), offer.priceCents);
  return { ok: true, reason: "", code, affiliate: c.affiliate ? String(c.affiliate) : null, discountCents, totalCents: offer.priceCents - discountCents };
}
