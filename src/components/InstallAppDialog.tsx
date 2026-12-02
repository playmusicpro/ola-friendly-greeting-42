import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Compass, Copy, EllipsisVertical, PlusSquare, Share, Smartphone, CheckCircle2, Download, Chrome } from "lucide-react";

const APP_URL = "https://playprooficialappgestaodecarreirapramusicos.lovable.app";

type Step = { title: string; text: string; art: ReactNode; copy?: boolean };

const Phone = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto flex h-44 w-32 flex-col overflow-hidden rounded-[1.4rem] border-2 border-gold/40 bg-[#09090b] p-2 shadow-[0_0_24px_hsl(var(--gold)/0.15)]">
    {children}
  </div>
);

const AppIcon = ({ size = "h-12 w-12" }: { size?: string }) => (
  <img src="/icon-192.png" alt="Ícone do Play Pro" className={`${size} rounded-xl border border-gold/30 object-cover`} />
);

const Highlight = ({ children }: { children: ReactNode }) => (
  <span className="flex animate-pulse items-center gap-1 rounded-lg border border-gold bg-gold/15 px-2 py-1 text-[10px] font-semibold text-gold">{children}</span>
);

const iosSteps: Step[] = [
  { title: "Abra no Safari", text: "No iPhone, a instalação funciona pelo Safari. Copie o link e cole na barra de endereço do Safari.", copy: true,
    art: <Phone><div className="flex flex-1 flex-col items-center justify-center gap-2"><Compass className="h-12 w-12 text-primary" /><span className="text-[10px] text-muted-foreground">Safari</span></div></Phone> },
  { title: "Toque em Compartilhar", text: "Na barra inferior do Safari, toque no ícone de Compartilhar (quadrado com seta para cima).",
    art: <Phone><div className="flex-1" /><div className="flex items-center justify-around rounded-lg bg-white/5 py-1.5"><ChevronLeft className="h-3 w-3 text-muted-foreground" /><Highlight><Share className="h-4 w-4" /></Highlight><ChevronRight className="h-3 w-3 text-muted-foreground" /></div></Phone> },
  { title: "Adicionar à Tela de Início", text: "Role a lista de opções e toque em “Adicionar à Tela de Início”.",
    art: <Phone><div className="flex flex-1 flex-col justify-end gap-1"><div className="h-4 rounded bg-white/5" /><div className="h-4 rounded bg-white/5" /><Highlight><PlusSquare className="h-3 w-3" /> Adicionar à Tela de Início</Highlight></div></Phone> },
  { title: "Confirme em Adicionar", text: "Confira o ícone do Play Pro e toque em “Adicionar” no canto superior direito.",
    art: <Phone><div className="flex justify-end"><Highlight>Adicionar</Highlight></div><div className="flex flex-1 flex-col items-center justify-center gap-1"><AppIcon /><span className="text-[10px] text-foreground">Play Pro</span></div></Phone> },
  { title: "Pronto!", text: "Abra o Play Pro pelo ícone na tela inicial. Ele abre em tela cheia, como um aplicativo.",
    art: <Phone><div className="grid flex-1 grid-cols-3 place-items-center gap-1 pt-2">{[0,1,2,3].map((i) => <div key={i} className="h-7 w-7 rounded-lg bg-white/10" />)}<AppIcon size="h-7 w-7" /></div><CheckCircle2 className="mx-auto h-5 w-5 text-success" /></Phone> },
];

const androidSteps: Step[] = [
  { title: "Abra no Chrome", text: "No Android, use o Google Chrome. Copie o link e cole na barra de endereço do Chrome.", copy: true,
    art: <Phone><div className="flex flex-1 flex-col items-center justify-center gap-2"><Chrome className="h-12 w-12 text-primary" /><span className="text-[10px] text-muted-foreground">Chrome</span></div></Phone> },
  { title: "Toque nos três pontinhos", text: "No canto superior direito do Chrome, toque no menu de três pontinhos.",
    art: <Phone><div className="flex items-center gap-1"><div className="h-4 flex-1 rounded bg-white/10" /><Highlight><EllipsisVertical className="h-4 w-4" /></Highlight></div><div className="flex-1" /></Phone> },
  { title: "Instalar app", text: "Toque em “Instalar app” ou “Adicionar à tela inicial”.",
    art: <Phone><div className="ml-auto flex w-24 flex-col gap-1 rounded-lg bg-white/5 p-1"><div className="h-3 rounded bg-white/10" /><div className="h-3 rounded bg-white/10" /><Highlight><Download className="h-3 w-3" /> Instalar app</Highlight></div></Phone> },
  { title: "Confirme a instalação", text: "Toque em “Instalar”. O ícone do Play Pro aparece na tela inicial e abre em tela cheia.",
    art: <Phone><div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg bg-white/5 p-2"><AppIcon size="h-9 w-9" /><span className="text-[10px]">Instalar Play Pro?</span><Highlight>Instalar</Highlight></div></Phone> },
];

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(APP_URL);
    toast.success("Link do app copiado!");
  } catch {
    toast.error("Não foi possível copiar. Link: " + APP_URL);
  }
};

const StepFlow = ({ steps }: { steps: Step[] }) => {
  const [i, setI] = useState(0);
  const step = steps[i];
  return (
    <div className="space-y-4">
      <div className="flex justify-center gap-1.5">
        {steps.map((_, n) => (
          <button key={n} type="button" aria-label={`Passo ${n + 1}`} onClick={() => setI(n)}
            className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-gold" : "w-1.5 bg-white/20"}`} />
        ))}
      </div>
      {step.art}
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-gold">Passo {i + 1} de {steps.length}</p>
        <h3 className="mt-1 text-base font-semibold">{step.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
      </div>
      {step.copy && (
        <Button variant="outline" className="w-full border-gold/40" onClick={copyLink}><Copy className="mr-2 h-4 w-4" />Copiar link do app</Button>
      )}
      <div className="flex gap-2">
        <Button variant="ghost" className="flex-1" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft className="mr-1 h-4 w-4" />Voltar</Button>
        <Button className="flex-1" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>Próximo<ChevronRight className="ml-1 h-4 w-4" /></Button>
      </div>
    </div>
  );
};

const InstallAppDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const isAndroid = typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-gold/20 bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Smartphone className="h-5 w-5 text-gold" />Instalar App no Celular</DialogTitle>
          <DialogDescription>Salve o Play Pro na tela inicial e use em tela cheia.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue={isAndroid ? "android" : "ios"}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ios">iPhone (iOS)</TabsTrigger>
            <TabsTrigger value="android">Android</TabsTrigger>
          </TabsList>
          <TabsContent value="ios" className="mt-4"><StepFlow steps={iosSteps} /></TabsContent>
          <TabsContent value="android" className="mt-4"><StepFlow steps={androidSteps} /></TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default InstallAppDialog;
