import { z } from "npm:zod@3.25.76";
import { checkCoupon, corsHeaders, getAdminClient, getPublicClient, json, listOffers, loadOffer } from "../_shared/offers.ts";
import { confirmPayment, mercadopago, safeOrigin } from "../_shared/mercadopago.ts";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list_offers") }),
  z.object({ action: z.literal("validate_coupon"), offer: z.string().min(1).max(64), couponCode: z.string().min(1).max(64) }),
  z.object({
    action: z.literal("create_preference"), offer: z.string().min(1).max(64),
    couponCode: z.string().min(1).max(64).optional(), email: z.string().trim().email().max(255).optional(),
    origin: z.string().max(255).optional(),
  }),
  z.object({ action: z.literal("check_order"), orderId: z.string().uuid() }),
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Pedido inválido.", details: parsed.error.flatten().fieldErrors }, 400);
  const body = parsed.data;

  try {
    const admin = getAdminClient();

    if (body.action === "list_offers") {
      const offers = (await listOffers(admin)).map(({ key, label, description, mode, interval, priceCents, currency, planType, highlight }) =>
        ({ key, label, description, mode, interval, priceCents, currency, planType, highlight }));
      return json({ offers });
    }

    if (body.action === "check_order") {
      const { data: order } = await admin.from("mp_payments").select("status, status_detail").eq("id", body.orderId).maybeSingle();
      if (!order) return json({ status: "not_found" });
      if (order.status === "pending") {
        const found = await mercadopago(`v1/payments/search?external_reference=${body.orderId}&sort=date_created&criteria=desc`);
        const results = (found?.results ?? []) as Array<{ id: number; status: string; status_detail?: string }>;
        const approved = results.find((r) => r.status === "approved");
        if (approved) return json({ status: await confirmPayment(admin, String(approved.id)) });
        const latest = results[0];
        if (latest && (latest.status === "rejected" || latest.status === "cancelled")) return json({ status: "rejected", detail: latest.status_detail ?? null });
        return json({ status: latest ? latest.status : "pending" });
      }
      return json({ status: order.status });
    }

    const offer = await loadOffer(admin, body.offer);
    if (!offer) return json({ error: "Oferta indisponível." }, 404);

    if (body.action === "validate_coupon") {
      const c = await checkCoupon(admin, offer, body.couponCode);
      return json({ valid: c.ok, reason: c.reason, couponCode: c.code, affiliate: c.affiliate, discountCents: c.discountCents, priceCents: offer.priceCents, totalCents: c.totalCents });
    }

    // create_preference: logado (token) ou visitante da LP (e-mail obrigatório)
    let userId: string | null = null;
    let email = body.email?.toLowerCase() ?? null;
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "").trim();
    if (token) {
      const { data } = await getPublicClient().auth.getUser(token);
      if (data.user?.email) { userId = data.user.id; email = data.user.email.toLowerCase(); }
    }
    if (!email) return json({ error: "Informe seu e-mail para continuar." }, 400);

    let total = offer.priceCents;
    let couponCode: string | null = null;
    if (body.couponCode) {
      const c = await checkCoupon(admin, offer, body.couponCode);
      if (!c.ok) return json({ error: c.reason || "Cupom inválido." }, 400);
      total = c.totalCents; couponCode = c.code;
    }
    const period = offer.mode === "subscription" ? (offer.interval === "year" ? "year" : "month") : null;

    const { data: order, error } = await admin.from("mp_payments").insert({
      user_id: userId, email, offer_key: offer.key, plan_type: offer.planType, plan_label: offer.planLabel,
      period, amount_cents: total, currency: "BRL", coupon_code: couponCode,
    }).select("id").single();
    if (error || !order) throw new Error(error?.message ?? "Falha ao criar pedido");

    const base = safeOrigin(body.origin ?? req.headers.get("origin"));
    const ret = (s: string) => `${base}/pagamento/${s}?pedido=${order.id}`;
    const pref = await mercadopago("checkout/preferences", {
      method: "POST",
      body: {
        items: [{ id: offer.key, title: `Play Pro · ${offer.label}`, quantity: 1, unit_price: total / 100, currency_id: "BRL" }],
        payer: { email },
        external_reference: order.id,
        metadata: { order_id: order.id, user_id: userId, email, offer_key: offer.key },
        notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/mp-webhook`,
        back_urls: { success: ret("sucesso"), pending: ret("pendente"), failure: ret("falha") },
        auto_return: "approved",
        payment_methods: { installments: offer.mode === "payment" ? 12 : 1 },
        statement_descriptor: "PLAYPRO",
      },
    });
    await admin.from("mp_payments").update({ mp_preference_id: pref.id }).eq("id", order.id);
    return json({ url: pref.init_point, orderId: order.id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[mp-checkout]", msg);
    return json({ error: "Não foi possível iniciar o pagamento. Tente novamente em instantes.", details: msg }, 500);
  }
});
