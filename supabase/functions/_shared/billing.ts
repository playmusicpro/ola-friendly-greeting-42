import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function getStripe(): Stripe {
  const key = Deno.env.get("STRIPE_SECRET_KEY") || "";
  if (!key) throw new Error("STRIPE_SECRET_KEY não está configurada");
  // deno-lint-ignore no-explicit-any
  return new Stripe(key, { apiVersion: "2023-10-16" as any });
}

/** Client with elevated privileges — only for server-side writes (edge functions). */
export function getAdminClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !key) {
    throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não estão configurados");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Client with the public key — used to validate the caller's token. */
export function getPublicClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_ANON_KEY não estão configurados");
  return createClient(url, key, { auth: { persistSession: false } });
}

export type Offer = {
  key: string;
  label: string;
  description: string | null;
  mode: "payment" | "subscription";
  interval: string | null;
  priceCents: number;
  currency: string;
  stripePriceId: string;
  planType: string;
  planLabel: string;
  highlight: boolean;
};

export function mapOffer(row: Record<string, unknown>): Offer {
  return {
    key: String(row.key),
    label: String(row.label),
    description: row.description == null ? null : String(row.description),
    mode: row.mode === "subscription" ? "subscription" : "payment",
    interval: row.interval == null ? null : String(row.interval),
    priceCents: Number(row.price_cents),
    currency: String(row.currency ?? "brl"),
    stripePriceId: String(row.stripe_price_id),
    planType: String(row.plan_type),
    planLabel: String(row.plan_label ?? "free"),
    highlight: Boolean(row.highlight),
  };
}

export function loadOffer(admin: SupabaseClient, key: string): Promise<Offer | null> {
  return admin
    .from("stripe_offers")
    .select("*")
    .eq("key", key)
    .eq("active", true)
    .maybeSingle()
    .then(({ data, error }) => {
      if (error) throw new Error(`Falha ao ler a oferta: ${error.message}`);
      return data ? mapOffer(data as Record<string, unknown>) : null;
    });
}
