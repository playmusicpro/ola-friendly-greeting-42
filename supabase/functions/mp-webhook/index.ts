import { corsHeaders, getAdminClient, json } from "../_shared/offers.ts";
import { confirmPayment } from "../_shared/mercadopago.ts";

// Notificação sem assinatura: serve só como gatilho; status e valor vêm da consulta ao Mercado Pago.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = new URL(req.url);
  let body: Record<string, any> = {};
  if (req.method === "POST") body = await req.json().catch(() => ({}));
  const type = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? body.type ?? body.topic ?? "";
  if (type !== "payment") return json({ ok: true, ignored: type || "none" });
  const id = String(url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? body?.data?.id ?? "");
  if (!/^\d{1,20}$/.test(id)) return json({ ok: true, ignored: "invalid_id" });
  try {
    const result = await confirmPayment(getAdminClient(), id);
    return json({ ok: true, result });
  } catch (e) {
    console.error("[mp-webhook]", e instanceof Error ? e.message : e);
    return json({ ok: false }, 500);
  }
});
