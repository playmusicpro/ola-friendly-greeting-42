import { useState, useEffect } from "react";
import { User, Music, Bell, HelpCircle, Info, Save, Check, Mail, Landmark, FileText, ChevronDown, Settings as SettingsIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useProfile } from "@/hooks/useProfile";
import { useTheme } from "next-themes";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { useToast } from "@/hooks/use-toast";
import ResetAllDataCard from "@/components/ResetAllDataCard";
import HelpCenter from "@/components/HelpCenter";
import Onboarding from "@/components/Onboarding";
import { useOnboarding } from "@/hooks/useOnboarding";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LegalProfileEditor from '@/components/LegalProfileEditor';

const Configuracoes = () => {
  const { profile, updateProfile, isLoading } = useProfile();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const { openOnboarding, showOnboarding, setShowOnboarding, completeOnboarding } = useOnboarding();
  
  const [formData, setFormData] = useState({
    nomeArtistico: '',
    email: '',
    generoMusical: '',
    cidade: '',
    telefone: '',
  });
  
  const [isSaving, setIsSaving] = useState(false);
  const [showHelpCenter, setShowHelpCenter] = useState(false);
  const [activeTab, setActiveTab] = useState("artist");

  useEffect(() => {
    if (profile) {
      setFormData({
        nomeArtistico: profile.name,
        email: profile.email ?? '',
        generoMusical: profile.generoMusical ?? '',
        cidade: profile.cidade ?? '',
        telefone: profile.telefone ?? '',
      });
    }
  }, [profile]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateProfile.mutateAsync({
        name: formData.nomeArtistico,
        email: formData.email,
        generoMusical: formData.generoMusical,
        cidade: formData.cidade,
        telefone: formData.telefone,
      });
      toast({
        title: "Configurações salvas!",
        description: "Suas alterações foram salvas com sucesso.",
      });
    } catch {
      toast({
        title: "Não foi possível salvar",
        description: "Suas alterações não foram salvas. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-page mx-auto w-full max-w-4xl space-y-5">
      <header className="flex items-center gap-3">
        <div className="rounded-lg bg-gold/10 p-3 text-gold"><SettingsIcon /></div>
        <h1 className="text-2xl font-semibold text-foreground">Configurações</h1>
      </header>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList aria-label="Áreas de Configurações" className="settings-tabs">
          <TabsTrigger id="settings-tab-artist" aria-controls="settings-panel-artist" value="artist"><User className="h-4 w-4" /><span>Perfil Artístico</span></TabsTrigger>
          <TabsTrigger id="settings-tab-legal" aria-controls="settings-panel-legal" value="legal"><FileText className="h-4 w-4" /><span>Dados Jurídicos &amp; Endereço</span></TabsTrigger>
          <TabsTrigger id="settings-tab-bank" aria-controls="settings-panel-bank" value="bank"><Landmark className="h-4 w-4" /><span>Dados Bancários</span></TabsTrigger>
        </TabsList>
      </Tabs>
      <div role="tabpanel" id="settings-panel-artist" aria-labelledby="settings-tab-artist" hidden={activeTab !== 'artist'}>
      {/* Profile */}
      <Card className="settings-card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-gold/10">
            <User className="h-5 w-5 text-gold" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Perfil Artístico</h2>
            
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome Artístico</Label>
              <Input 
                id="nome" 
                placeholder="Seu nome artístico" 
                value={formData.nomeArtistico}
                onChange={(e) => handleInputChange('nomeArtistico', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="seu@email.com" 
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="genero">Gênero Musical Principal</Label>
            <Input 
              id="genero" 
              placeholder="Ex: Sertanejo, Rock, MPB..." 
              value={formData.generoMusical}
              onChange={(e) => handleInputChange('generoMusical', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cidade">Cidade</Label>
              <Input 
                id="cidade" 
                placeholder="Sua cidade" 
                value={formData.cidade}
                onChange={(e) => handleInputChange('cidade', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone</Label>
              <Input 
                id="telefone" 
                placeholder="(11) 99999-9999" 
                value={formData.telefone}
                onChange={(e) => handleInputChange('telefone', e.target.value)}
              />
            </div>
          </div>
        </div>

      {/* Save Button */}
      <Button 
        variant="gold"
        onClick={handleSave}
        disabled={isSaving || isLoading || !profile}
        className="settings-save mt-6 gap-2"
      >
        {isSaving ? (
          <>
            <Check className="h-4 w-4" />
            Salvando...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Salvar Alterações
          </>
        )}
      </Button>

      </Card>
      </div>
      <div role="tabpanel" id={`settings-panel-${activeTab === 'bank' ? 'bank' : 'legal'}`} aria-labelledby={`settings-tab-${activeTab === 'bank' ? 'bank' : 'legal'}`} hidden={activeTab === 'artist'}>
        <LegalProfileEditor section={activeTab === 'bank' ? 'bank' : 'legal'} />
      </div>
      <details className="settings-extra">
        <summary className="flex cursor-pointer items-center justify-between gap-3 py-4 text-sm font-medium text-gold"><span>Preferências, ajuda e conta</span><ChevronDown className="h-4 w-4" /></summary>
        <div className="space-y-4 pb-4">

      {/* Preferences */}
      <section className="border-b border-border py-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-lg bg-primary/10">
            <Music className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Preferências</h2>
            <p className="text-sm text-muted-foreground">Configure a experiência do app</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium">Idioma</p>
              <p className="text-sm text-muted-foreground">Português (Brasil)</p>
            </div>
<span className="text-xs text-muted-foreground">PT-BR</span>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <Label htmlFor="appearance-theme" className="font-medium">Tema / Aparência</Label>
              <p className="text-sm text-muted-foreground">Escuro</p>
            </div>
            <Select value={theme ?? 'classic'} onValueChange={(value) => {
              setTheme(value);
              toast({ title: "Tema atualizado" });
            }}>
              <SelectTrigger id="appearance-theme" className="w-full sm:w-60">
                <SelectValue placeholder="Selecione o tema" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classic"><span className="inline-flex items-center gap-2"><span className="theme-swatch theme-swatch-classic" />Preto, Azul e Dourado</span></SelectItem>
                <SelectItem value="soft-pink"><span className="inline-flex items-center gap-2"><span className="theme-swatch theme-swatch-pink" />Rosa Neon Suave</span></SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium">Moeda</p>
              <p className="text-sm text-muted-foreground">Real (R$)</p>
            </div>
<span className="text-xs text-muted-foreground">BRL</span>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="border-b border-border py-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-lg bg-primary/10">
            <Bell className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Notificações</h2>
            <p className="text-sm text-muted-foreground">Em breve</p>
          </div>
        </div>

        <p className="text-muted-foreground text-sm">
          Em breve você poderá receber lembretes sobre shows, metas e gastos diretamente no app.
        </p>
      </section>

      {/* Help */}
      <section className="border-b border-border py-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-lg bg-gold/10">
            <HelpCircle className="h-6 w-6 text-gold" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Ajuda e Suporte</h2>
            <p className="text-sm text-muted-foreground">Precisa de ajuda?</p>
          </div>
        </div>

        <div className="space-y-3">
          <Button variant="outline" className="w-full justify-start" onClick={openOnboarding}>
            <Info className="h-4 w-4 mr-2" />
            Tutorial: Como usar o Play Pro
          </Button>
          <Button variant="outline" className="w-full justify-start" onClick={() => setShowHelpCenter(true)}>
            <HelpCircle className="h-4 w-4 mr-2" />
            Central de Ajuda
          </Button>
          <Button variant="outline" className="w-full justify-start" asChild>
            <a href="mailto:playmusicpro.oficial@gmail.com?subject=Suporte%20Play%20Music%20Pro">
              <Mail className="h-4 w-4 mr-2" />
              Falar com o Suporte
            </a>
          </Button>
        </div>
      </section>
      
      {/* Modais */}
      <Onboarding
        isOpen={showOnboarding}
        onComplete={completeOnboarding}
        onClose={() => setShowOnboarding(false)}
      />
      
      <HelpCenter
        isOpen={showHelpCenter}
        onClose={() => setShowHelpCenter(false)}
      />

      <ResetAllDataCard />

      <footer className="space-y-1 text-center text-xs text-muted-foreground"><p>Play Pro · Versão 1.0.0</p><p>© 2024 Play Pro. Assistente para músicos profissionais.</p></footer>
        </div>
      </details>
    </div>
  );
};

export default Configuracoes;
