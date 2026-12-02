import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

type State = "checking" | "approved" | "pending" | "failed";

/** Retorno do Mercado Pago: confirma no servidor; nunca confia no status da URL. */
export default function PagamentoRetorno() {
  const { etapa } = useParams();
  const [params] = useSearchParams();
  const orderId = params.get("pedido");
  const { isAuthenticated } = useAuth();
  const [state, setState] = useState<State>(orderId ? "checking" : etapa === "falha" ? "failed" : "pending");
  const tries = useRef(0);

  useEffect(() => {
    if (!orderId) return;
    let stop = false;
    const check = async () => {
      const { data } = await supabase.functions.invoke("mp-checkout", { body: { action: "check_order", orderId } });
      if (stop) return;
      const s = data?.status as string | undefined;
      if (s === "approved") { setState("approved"); return; }
      if (s === "rejected" || (etapa === "falha" && s !== "in_process")) { setState("failed"); return; }
      setState("pending");
      if (tries.current++ < 40) setTimeout(check, 4000);
    };
    void check();
    return () => { stop = true; };
  }, [orderId, etapa]);

  const ui = {
    checking: { icon: <Loader2 className="h-12 w-12 animate-spin text-gold" />, title: "Confirmando seu pagamento…", text: "Isso leva só alguns segundos." },
    approved: { icon: <CheckCircle2 className="h-12 w-12 text-emerald-400" />, title: "Pagamento aprovado!", text: isAuthenticated ? "Seu acesso ao Play Pro já está liberado." : "Crie sua conta (ou entre) com o mesmo e-mail usado no pagamento para acessar o Play Pro." },
    pending: { icon: <Clock3 className="h-12 w-12 text-amber-400" />, title: "Pagamento em análise", text: "Assim que o Mercado Pago confirmar (no Pix costuma ser na hora), seu acesso é liberado. Pode deixar esta tela aberta." },
    failed: { icon: <XCircle className="h-12 w-12 text-destructive" />, title: "Pagamento não concluído", text: "Nada foi cobrado. Você pode tentar de novo com outro cartão ou pelo Pix." },
  }[state];

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <section className="w-full max-w-md space-y-4 rounded-2xl border border-gold/15 bg-card/70 p-6 text-center backdrop-blur-xl">
        <div className="flex justify-center">{ui.icon}</div>
        <h1 className="text-xl font-semibold">{ui.title}</h1>
        <p className="text-sm text-muted-foreground">{ui.text}</p>
        {state === "approved" && (
          <Button asChild className="w-full h-11"><Link to={isAuthenticated ? "/dashboard?concluido=1" : "/login"}>{isAuthenticated ? "Abrir o Play Pro" : "Criar conta ou entrar"}</Link></Button>
        )}
        {state === "failed" && (
          <Button asChild className="w-full h-11"><Link to={isAuthenticated ? "/planos" : "/assinar"}>Tentar novamente</Link></Button>
        )}
        {state === "pending" && (
          <Button variant="outline" asChild className="w-full h-11"><Link to={isAuthenticated ? "/planos" : "/login"}>Voltar</Link></Button>
        )}
      </section>
    </main>
  );
}
