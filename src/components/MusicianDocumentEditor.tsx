import { useEffect, useRef, useState } from 'react';
import { Download, Share2, Save, FileText, ExternalLink, ClipboardPaste, X, UserRoundPen, Upload, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useLegalProfile, useMusicianDocuments } from '@/hooks/useMusicianDocuments';
import { useProfile } from '@/hooks/useProfile';
import { useFinancialData } from '@/hooks/useFinancialData';
import { buildDocumentSections, documentModels, emptyLegalProfile, newDocumentDraft, parseClientText, documentBalance, validateDocument, type DocumentDraft, type DocumentModel } from '@/lib/musicianDocuments';
import { downloadDocument, generateMusicianPdf, shareDocument, validateAttachment } from '@/lib/musicianDocumentPdf';
import { GOVBR_SIGNER_URL } from '@/lib/musicianReceipt';
import { formatCurrency } from '@/lib/calculations';
import LegalProfileFields from './LegalProfileFields';
import type { Show } from '@/types';
import { toast } from 'sonner';

export default function MusicianDocumentEditor({ initialShow, receiptOnly = false, initialModel = 'receipt', onSaved }: { initialShow?: Show; receiptOnly?: boolean; initialModel?: DocumentModel; onSaved?: () => void }) {
  const { profile: legal, isLoading, error: legalError } = useLegalProfile();
  const { profile: basic, isLoading: basicLoading } = useProfile();
  const { save } = useMusicianDocuments(); const { shows } = useFinancialData();
  const [draft, setDraft] = useState(() => ({ ...newDocumentDraft(emptyLegalProfile(), initialShow), model: receiptOnly ? 'receipt' as const : initialModel }));
  const isReceipt = draft.model === 'receipt';
  const initialized = useRef(false);
  const [pasted, setPasted] = useState(''); const [attachment, setAttachment] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null); const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (initialized.current || isLoading || basicLoading || !legal) return;
    initialized.current = true;
    const contractor = { ...legal, full_name: legal.full_name || basic?.name || '', email: legal.email || basic?.email || '', phone: legal.phone || basic?.telefone || '', city: legal.city || basic?.cidade || '', state: legal.state || basic?.estado || '' };
    setDraft(prev => ({ ...prev, contractor, jurisdiction: prev.jurisdiction || [contractor.city, contractor.state].filter(Boolean).join('/') }));
  }, [isLoading, basicLoading, legal, basic]);
  const field = <K extends keyof DocumentDraft>(key: K, value: DocumentDraft[K]) => setDraft(prev => ({ ...prev, [key]: value }));
  const name = `playpro-${draft.model}-${draft.date || 'documento'}.pdf`;
  const run = async (action: 'download' | 'share' | 'save') => {
    const invalid = validateDocument(draft); if (invalid) { toast.error(invalid); return; }
    setBusy(action);
    try {
      const pdf = await generateMusicianPdf(draft, attachment);
      if (action === 'download') { downloadDocument(pdf, name); toast.success('PDF gerado com sucesso'); }
      if (action === 'save') { await save.mutateAsync({ draft, pdf, attachment }); toast.success('Documento salvo no histórico'); onSaved?.(); }
      if (action === 'share') {
        const result = await shareDocument(pdf, name, `${documentModels[draft.model]}\n${draft.event || draft.venue} · ${draft.date.split('-').reverse().join('/')}\nContratado: ${draft.contractor.full_name}\nCachê: ${formatCurrency(draft.fee)} · Saldo: ${formatCurrency(documentBalance(draft))}`);
        if (result === 'manual') toast.info('PDF baixado. Anexe o arquivo à conversa do WhatsApp.');
      }
    } catch (error) { if (!(error instanceof Error && error.name === 'AbortError')) toast.error(error instanceof Error ? error.message : 'Não foi possível gerar o documento'); }
    finally { setBusy(null); }
  };
  const textField = (key: 'establishment' | 'event' | 'date' | 'start' | 'end' | 'venue' | 'address' | 'paymentDeadline' | 'jurisdiction' | 'witness1' | 'witness2', label: string, type = 'text') => <div className="space-y-1.5" key={key}><Label htmlFor={`doc-${key}`}>{label}</Label><Input id={`doc-${key}`} type={type} maxLength={255} value={draft[key]} onChange={e => field(key, e.target.value)} /></div>;
  const amountField = (key: 'fee' | 'deposit' | 'extraHour' | 'cancellationPercent', label: string) => <div className="space-y-1.5" key={key}><Label htmlFor={`doc-${key}`}>{label}</Label><Input id={`doc-${key}`} type="number" min={0} max={key === 'cancellationPercent' ? 100 : undefined} step="0.01" value={draft[key]} onChange={e => field(key, Number(e.target.value))} /></div>;
  const longField = (key: 'sound' | 'ceremony' | 'reception' | 'rider' | 'structure' | 'cancellation' | 'rescheduling' | 'notes', label: string) => <div key={key} className="space-y-1.5"><Label htmlFor={`doc-${key}`}>{label}</Label><Textarea id={`doc-${key}`} maxLength={3000} value={draft[key]} onChange={e => field(key, e.target.value)} /></div>;

  return <div className="space-y-6 min-w-0">
    {!isReceipt && <p className="text-xs text-muted-foreground">Minuta para conferência das partes. Para situações específicas, solicite revisão jurídica antes de assinar.</p>}
    {legalError && <p role="alert" className="text-destructive">Não foi possível carregar seu perfil jurídico. Reabra esta tela para tentar novamente.</p>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {!receiptOnly && <div className="space-y-1.5"><Label htmlFor="doc-model">Modelo</Label><Select value={draft.model} onValueChange={v => field('model', v as DocumentModel)}><SelectTrigger id="doc-model" className="h-auto min-h-10 [&>span]:whitespace-normal [&>span]:text-left"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(documentModels).map(([key, label]) => <SelectItem value={key} key={key}>{label}</SelectItem>)}</SelectContent></Select></div>}
      {!initialShow && <div className="space-y-1.5"><Label htmlFor="doc-show">Preencher com show</Label><Select value={draft.showId || 'none'} onValueChange={id => { const show = shows.find(s => s.id === id); setDraft(prev => ({ ...newDocumentDraft(prev.contractor, show), model: prev.model })); setAttachment(null); }}><SelectTrigger id="doc-show"><SelectValue placeholder="Selecionar show" /></SelectTrigger><SelectContent><SelectItem value="none">Novo documento sem show</SelectItem>{shows.map(show => <SelectItem key={show.id} value={show.id}>{show.title || show.local} · {show.date}</SelectItem>)}</SelectContent></Select></div>}
    </div>
    <Collapsible className="border-y border-border py-4" defaultOpen={!legal?.full_name}>
      <CollapsibleTrigger asChild><Button type="button" variant="outline" className="group w-full h-auto min-h-16 rounded-lg justify-start gap-3 whitespace-normal p-4 text-left"><UserRoundPen className="h-5 w-5 shrink-0" /><span className="min-w-0"><span className="block font-semibold">Dados do Contratado · Editar perfil</span><span className="block text-xs font-normal opacity-80 break-words">{draft.contractor.full_name || 'Seus dados'}</span></span></Button></CollapsibleTrigger>
      <CollapsibleContent className="pt-4"><LegalProfileFields value={draft.contractor} onChange={value => field('contractor', value)} prefix="doc-contractor" /></CollapsibleContent>
    </Collapsible>
    <section className="space-y-4 border-b border-border pb-5">
      <h2 className="text-lg font-semibold">Contratante / Responsável</h2>
      {textField('establishment', 'Estabelecimento / Organização')}
      {!receiptOnly && <div className="space-y-2"><Label htmlFor="paste-client">Colar dados do cliente</Label><Textarea id="paste-client" value={pasted} maxLength={10000} onChange={e => setPasted(e.target.value)} placeholder={'Nome: Maria Silva\nCPF: 000.000.000-00\nTelefone: (11) 99999-9999'} /><Button variant="outline" size="sm" disabled={!pasted.trim()} onClick={() => { const values = parseClientText(pasted); if (!Object.keys(values).length) { toast.info('Não reconheci os dados. Preencha os campos abaixo.'); return; } field('client', { ...draft.client, ...values }); toast.success('Dados preenchidos. Confira antes de gerar.'); }}><ClipboardPaste />Preencher dados</Button></div>}
      {receiptOnly || draft.model === 'receipt' ? <>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{(['full_name', 'tax_id', 'phone', 'email'] as const).map(key => <div className="space-y-1.5" key={key}><Label htmlFor={`client-${key}`}>{({ full_name: 'Nome do responsável', tax_id: 'CPF / CNPJ', phone: 'Telefone / WhatsApp', email: 'E-mail' })[key]}</Label><Input id={`client-${key}`} value={draft.client[key]} maxLength={255} onChange={e => field('client', { ...draft.client, [key]: e.target.value })} /></div>)}</div>
      </> : <LegalProfileFields value={draft.client} onChange={value => field('client', value)} prefix="doc-client" compact />}
    </section>
    <section className="space-y-4 border-b border-border pb-5"><h2 className="text-base font-semibold">{isReceipt ? 'Apresentação realizada' : 'Evento e apresentação'}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{textField('event', 'Nome do evento')}{textField('venue', 'Local *')}{textField('date', 'Data *', 'date')}{textField('start', 'Início *', 'time')}{textField('end', 'Término', 'time')}{textField('address', 'Endereço do evento')}</div>
      {longField('sound', 'Som / Equipamentos e responsabilidades')}
    </section>
    <section className="space-y-4 border-b border-border pb-5"><h2 className="text-base font-semibold">{isReceipt ? 'Pagamentos registrados' : 'Cachê e pagamentos'}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{amountField('fee', 'Cachê total (R$) *')}{amountField('deposit', 'Sinal (R$)')}{textField('paymentDeadline', isReceipt ? 'Data de quitação registrada' : 'Prazo / Data de quitação', 'date')}<div className="space-y-1.5"><Label>{isReceipt ? 'Saldo pendente registrado' : 'Saldo a pagar'}</Label><p className="font-semibold text-gold">{formatCurrency(documentBalance(draft))}</p></div></div>
      <div className="flex flex-wrap gap-5"><div className="flex items-center gap-2"><Switch id="doc-deposit-received" checked={draft.depositReceived} onCheckedChange={v => field('depositReceived', v)} /><Label htmlFor="doc-deposit-received">Sinal recebido</Label></div><div className="flex items-center gap-2"><Switch id="doc-settled" checked={draft.settled} onCheckedChange={v => field('settled', v)} /><Label htmlFor="doc-settled">Cachê quitado</Label></div></div>
      <div className="space-y-2"><Label htmlFor="doc-pix-attachment">Comprovante Pix (opcional)</Label><Input ref={fileInput} id="doc-pix-attachment" className="sr-only" type="file" accept="application/pdf,image/jpeg,image/png" onChange={e => { const file = e.target.files?.[0]; if (!file) { setAttachment(null); return; } const invalid = validateAttachment(file); if (invalid) { toast.error(invalid); e.target.value = ''; setAttachment(null); return; } setAttachment(file); }} /><Button type="button" variant="outline" className="w-full rounded-lg h-auto min-h-12 gap-2 whitespace-normal px-3 py-3" onClick={() => fileInput.current?.click()}><Upload className="shrink-0 h-4 w-4" />{attachment ? 'Trocar arquivo anexado' : 'Anexar comprovante'}</Button><p className="text-xs text-muted-foreground">PDF, JPG ou PNG · até 15 MB</p>{attachment && <div className="flex items-center gap-2"><span className="min-w-0 flex-1 text-sm break-all">{attachment.name}</span><Button type="button" size="icon" variant="outline" className="shrink-0" aria-label="Remover anexo Pix" onClick={() => { setAttachment(null); if (fileInput.current) fileInput.current.value = ''; }}><X /></Button></div>}</div>
    </section>
    {draft.model !== 'receipt' && <section className="space-y-4 border-t border-border pt-5"><h2 className="text-lg font-semibold">Condições do contrato</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{amountField('extraHour', 'Hora extra (R$ / hora)')}{amountField('cancellationPercent', 'Multa sobre parcela não executada (%)')}{textField('jurisdiction', 'Foro (cidade / UF) *')}</div>
      {longField('cancellation', 'Cancelamento · condições negociadas')}{longField('rescheduling', 'Reagendamento · condições negociadas')}
      {draft.model === 'complete' && <>{longField('ceremony', 'Cerimônia · escopo e horários')}{longField('reception', 'Recepção · escopo e horários')}{longField('rider', 'Rider técnico / Energia')}{longField('structure', 'Estrutura / Camarim')}<div className="flex items-center gap-2"><Switch id="doc-image" checked={draft.imagePermission} onCheckedChange={v => field('imagePermission', v)} /><Label htmlFor="doc-image">Autorizar divulgação da imagem das partes</Label></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{textField('witness1', 'Testemunha 1 · Nome e CPF')}{textField('witness2', 'Testemunha 2 · Nome e CPF')}</div></>}
    </section>}
    {longField('notes', isReceipt ? 'Observações da prestação' : 'Condições adicionais')}
    <Collapsible className="border-y border-border py-4"><CollapsibleTrigger asChild><Button type="button" variant="outline" className="w-full rounded-lg min-h-12 gap-2 justify-start"><FileText className="shrink-0" />Conferir documento<ChevronDown className="ml-auto shrink-0" /></Button></CollapsibleTrigger><CollapsibleContent className="pt-4 space-y-5">{buildDocumentSections(draft).map(section => <div key={section.heading}><h3 className="font-semibold text-sm">{section.heading}</h3><p className="text-sm text-muted-foreground whitespace-pre-wrap break-words mt-1 leading-relaxed">{section.text}</p></div>)}</CollapsibleContent></Collapsible>
    {!isReceipt && <div className="space-y-3"><h2 className="text-base font-semibold">Assinatura Gov.br</h2><p className="text-sm text-muted-foreground">Baixe o PDF e envie às partes para assinatura no serviço oficial. Este documento ainda não está assinado.</p><Button variant="outline" className="w-full rounded-lg h-auto min-h-12 whitespace-normal gap-2" asChild><a href={GOVBR_SIGNER_URL} target="_blank" rel="noopener noreferrer"><ExternalLink className="shrink-0" />Abrir assinatura Gov.br</a></Button></div>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-border pt-5">{([{ action: 'download', label: 'Baixar PDF', icon: Download }, { action: 'share', label: 'Enviar pelo WhatsApp', icon: Share2 }, { action: 'save', label: 'Salvar no Histórico', icon: Save }] as const).map(({ action, label, icon: Icon }) => <Button type="button" key={action} variant={action === 'download' ? 'default' : 'outline'} disabled={!!busy || isLoading || basicLoading || !!legalError} className="w-full rounded-lg h-auto min-h-12 whitespace-normal gap-2 px-3 py-3" onClick={() => void run(action)}><Icon className="shrink-0 h-4 w-4" />{busy === action ? 'Preparando…' : label}</Button>)}</div>
    <p className="text-xs text-muted-foreground">Ajustes neste documento não alteram os recebimentos ou o cadastro do show.</p>
  </div>;
}