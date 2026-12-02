import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBRL, type BillingOffer } from "@/lib/billing";

/** Checkout público para os botões da página de vendas: /assinar?plano=<chave>. */
export default function Assinar() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [offers, setOffers] = useState<BillingOffer[]>([]);
  const [selected, setSelected] = useState(params.get("plano") ?? "");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.functions.invoke("mp-checkout", { body: { action: "list_offers" } }).then(({ data }) => {
      const list = (data?.offers ?? []) as BillingOffer[];
      setOffers(list);
      setSelected((s) => (list.some((o) => o.key === s) ? s : list[0]?.key ?? ""));
    });
  }, []);
  useEffect(() => { if (user?.email) setEmail(user.email); }, [user?.email]);

  const pay = async () => {
    const mail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { toast.error("Informe um e-mail válido."); return; }
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("mp-checkout", {
      body: { action: "create_preference", offer: selected, email: mail, origin: window.location.origin },
    });
    if (error || !data?.url) {
      setBusy(false);
      toast.error(data?.error ?? "Não foi possível iniciar o pagamento.");
      return;
    }
    window.location.href = data.url;
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <section className="w-full max-w-md space-y-5 rounded-2xl border border-gold/15 bg-card/70 p-6 backdrop-blur-xl">
        <header className="flex items-center gap-3">
          <img src="/logo.jpg" alt="Play Pro" className="h-10 w-auto rounded-lg" />
          <div>
            <h1 className="text-lg font-semibold">Assinar o Play Pro</h1>
            <p className="text-xs text-muted-foreground">Pagamento seguro pelo Mercado Pago</p>
          </div>
        </header>
        <div className="space-y-2" role="radiogroup" aria-label="Plano">
          {offers.length === 0 && <p className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Carregando planos…</p>}
          {offers.map((o) => (
            <button key={o.key} type="button" role="radio" aria-checked={selected === o.key} onClick={() => setSelected(o.key)}
              className={`w-full flex justify-between rounded-xl border px-4 py-3 text-left text-sm ${selected === o.key ? "border-gold bg-gold/10" : "border-foreground/10"}`}>
              <span>{o.label}<span className="block text-xs text-muted-foreground">{o.interval === "year" ? "Avulso · válido por 1 ano, sem cobrança automática" : o.interval === "month" ? "Avulso · válido por 1 mês, sem cobrança automática" : "Pagamento único · acesso vitalício"}</span></span><span className="font-semibold">{formatBRL(o.priceCents)}</span>
            </button>
          ))}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="assinar-email">Seu e-mail</Label>
          <Input id="assinar-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" disabled={!!user} />
          <p className="text-xs text-muted-foreground">Use este mesmo e-mail para criar sua conta e o acesso é liberado sozinho.</p>
        </div>
        <Button className="w-full h-11" disabled={busy || !selected} onClick={() => void pay()}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Lock className="h-4 w-4 mr-2" />}Ir para o pagamento
        </Button>
        <p className="text-center text-xs text-muted-foreground">Já tem conta? <Link to="/login" className="text-gold underline">Entrar</Link></p>
      </section>
    </main>
  );
}
