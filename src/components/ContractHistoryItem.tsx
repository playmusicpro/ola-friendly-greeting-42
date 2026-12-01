import { useRef, useState } from 'react';
import { Download, Share2, Upload, Eye, Trash2, RefreshCw, MessageCircle, Copy, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useMusicianDocuments } from '@/hooks/useMusicianDocuments';
import { downloadDocument, shareDocument } from '@/lib/musicianDocumentPdf';
import { buildContractMessage, whatsappDigits } from '@/lib/contractWhatsapp';
import type { DocumentDraft } from '@/lib/musicianDocuments';
import { toast } from 'sonner';

export interface HistoryDoc { id: string; title: string; model: string; pdf_path: string; created_at: string; payload: unknown; signed_path: string | null; signed_name: string | null; signed_at: string | null }

const errMsg = (e: unknown) => e instanceof Error ? e.message : 'Não foi possível concluir.';

export default function ContractHistoryItem({ item }: { item: HistoryDoc }) {
  const { readPdf, uploadSigned, removeSigned } = useMusicianDocuments();
  const [busy, setBusy] = useState(false); const [waOpen, setWaOpen] = useState(false); const [confirmRemove, setConfirmRemove] = useState(false);
  const [message, setMessage] = useState(''); const [uploadError, setUploadError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const draft = (item.payload || {}) as Partial<DocumentDraft>;
  const isContract = true; const signed = !!item.signed_path;
  const fileOf = (path: string) => `playpro-${item.id}${path.includes('assinado') ? '-assinado' : ''}.${path.split('.').pop()}`;
  const mainPath = signed ? item.signed_path! : item.pdf_path;

  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) toast.error(errMsg(e)); } finally { setBusy(false); } };
  const download = (path: string) => run(async () => downloadDocument(await readPdf(path), fileOf(path)));
  const view = (path: string) => run(async () => { const blob = await readPdf(path); const url = URL.createObjectURL(blob); window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60000); });
  const share = () => run(async () => { if (await shareDocument(await readPdf(mainPath), fileOf(mainPath), item.title) === 'manual') toast.info('Arquivo baixado. Anexe-o à conversa do WhatsApp.'); });
  const onFile = (file?: File) => { if (!file) return; setUploadError(''); if (!['application/pdf','image/jpeg','image/png'].includes(file.type)) { setUploadError('Formato inválido. Envie PDF, JPG ou PNG.'); return; } if (file.size > 15 * 1024 * 1024) { setUploadError('Arquivo acima de 15 MB.'); return; } uploadSigned.mutate({ id: item.id, file, previous: item.signed_path }, { onSuccess: () => toast.success('Contrato assinado anexado'), onError: e => { setUploadError(errMsg(e)); toast.error(errMsg(e)); } }); if (input.current) input.current.value = ''; };
  const openWa = () => { setMessage(buildContractMessage(draft, signed)); setWaOpen(true); };
  const phone = whatsappDigits(draft.client?.phone);
  const sendWa = () => { window.open(`https://wa.me/${phone ?? ''}?text=${encodeURIComponent(message)}`, '_blank', 'noopener'); };
  const working = busy || uploadSigned.isPending || removeSigned.isPending;

  return <li className="dashboard-block p-4 space-y-3 list-none">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0 flex-1"><h2 className="font-medium break-words">{item.title}</h2><p className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString('pt-BR')}</p></div>
      {isContract && (signed ? <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 gap-1"><CheckCircle2 className="h-3 w-3" />Assinado anexado</Badge> : <Badge variant="outline" className="text-amber-400 border-amber-500/40 gap-1"><Clock className="h-3 w-3" />Aguardando assinatura</Badge>)}
    </div>
    {signed && <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm space-y-2">
      <p className="break-all"><span className="text-muted-foreground">Arquivo: </span>{item.signed_name}</p>
      <p className="text-xs text-muted-foreground">Enviado em {new Date(item.signed_at!).toLocaleString('pt-BR')}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" className="rounded-lg" disabled={working} onClick={() => view(item.signed_path!)}><Eye />Visualizar</Button>
        <Button size="sm" variant="outline" className="rounded-lg" disabled={working} onClick={() => download(item.signed_path!)}><Download />Baixar</Button>
        <Button size="sm" variant="outline" className="rounded-lg" disabled={working} onClick={() => input.current?.click()}><RefreshCw />Substituir</Button>
        <Button size="sm" variant="outline" className="rounded-lg text-destructive" disabled={working} onClick={() => setConfirmRemove(true)}><Trash2 />Remover</Button>
      </div>
    </div>}
    {uploadError && <p role="alert" className="text-sm text-destructive">Falha no envio: {uploadError} Tente novamente.</p>}
    <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" className="hidden" aria-label="Arquivo do contrato assinado" onChange={e => onFile(e.target.files?.[0])} />
    <div className="flex flex-wrap gap-2">
      {!signed && <Button size="sm" className="rounded-lg bg-gold text-black hover:bg-gold/90" disabled={working} onClick={() => input.current?.click()}><Upload />{uploadSigned.isPending ? 'Enviando…' : 'Subir Contrato Assinado'}</Button>}
      {isContract && <Button size="sm" variant={signed ? 'default' : 'outline'} className={`rounded-lg ${signed ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`} disabled={working} onClick={openWa}><MessageCircle />Enviar via WhatsApp</Button>}
      <Button size="sm" variant="outline" className="rounded-lg" disabled={working} onClick={() => download(item.pdf_path)}><Download />{signed ? 'PDF original' : 'Baixar PDF'}</Button>
      {!isContract && <Button size="sm" variant="outline" className="rounded-lg" disabled={working} onClick={share}><Share2 />Compartilhar</Button>}
    </div>

    <Dialog open={waOpen} onOpenChange={setWaOpen}><DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>Enviar via WhatsApp</DialogTitle><DialogDescription>Revise a mensagem. {phone ? 'O WhatsApp abrirá direto com o contratante.' : 'Sem telefone do contratante: você escolherá o contato no WhatsApp.'}</DialogDescription></DialogHeader>
      <Textarea value={message} onChange={e => setMessage(e.target.value)} rows={14} aria-label="Mensagem do WhatsApp" className="text-sm" />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="rounded-lg" onClick={async () => { try { await navigator.clipboard.writeText(message); toast.success('Mensagem copiada'); } catch { toast.error('Não foi possível copiar'); } }}><Copy />Copiar</Button>
        <Button variant="outline" className="rounded-lg" disabled={working} onClick={() => download(mainPath)}><Download />Baixar {signed ? 'assinado' : 'PDF'}</Button>
        <Button variant="outline" className="rounded-lg" disabled={working} onClick={share}><Share2 />Compartilhar arquivo</Button>
        <Button className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white" disabled={!message.trim()} onClick={sendWa}><MessageCircle />Abrir WhatsApp</Button>
      </div>
      <p className="text-xs text-muted-foreground">Dica: baixe o arquivo antes e anexe-o na conversa logo após enviar a mensagem.</p>
    </DialogContent></Dialog>

    <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>Remover contrato assinado?</AlertDialogTitle><AlertDialogDescription>O arquivo anexado será apagado. O contrato original continua no histórico.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => removeSigned.mutate({ id: item.id, path: item.signed_path! }, { onSuccess: () => toast.success('Arquivo assinado removido'), onError: e => toast.error(errMsg(e)) })}>Confirmar remoção</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </li>;
}
