import { useState } from 'react';
import { Download, Share2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MusicianDocumentEditor from '@/components/MusicianDocumentEditor';
import { useMusicianDocuments } from '@/hooks/useMusicianDocuments';
import { downloadDocument, shareDocument } from '@/lib/musicianDocumentPdf';
import { toast } from 'sonner';

export default function Contratos() {
  const { history, readPdf } = useMusicianDocuments(); const [busy, setBusy] = useState<string | null>(null);
  return <div className="space-y-6 max-w-4xl mx-auto">
    <header className="flex items-start gap-3"><FileText className="h-7 w-7 text-gold shrink-0" /><h1 className="text-2xl font-semibold">Contratos e Comprovantes</h1></header>
    <Tabs defaultValue="new"><TabsList className="w-full"><TabsTrigger value="new" className="flex-1">Novo documento</TabsTrigger><TabsTrigger value="history" className="flex-1">Histórico</TabsTrigger></TabsList>
      <TabsContent value="new" className="mt-6"><MusicianDocumentEditor /></TabsContent>
      <TabsContent value="history" className="mt-6 space-y-4">
        {history.isLoading && <p role="status">Carregando histórico…</p>}
        {history.error && <div role="alert"><p className="text-destructive">{history.error.message}</p><Button variant="outline" onClick={() => void history.refetch()}>Tentar novamente</Button></div>}
        {!history.isLoading && !history.error && !history.data?.pages.flat().length && <p className="text-muted-foreground">Nenhum documento salvo.</p>}
        <ul className="divide-y divide-border">{history.data?.pages.flat().map(item => <li key={item.id} className="flex flex-wrap gap-3 items-center justify-between py-4"><div className="min-w-0 flex-1"><h2 className="font-medium break-words">{item.title}</h2><p className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString('pt-BR')}</p></div><div className="flex gap-2">{(['download', 'share'] as const).map(action => <Button key={action} variant="outline" size="icon" disabled={!!busy} aria-label={`${action === 'download' ? 'Baixar' : 'Compartilhar'} ${item.title}`} onClick={async () => { setBusy(item.id); try { const pdf = await readPdf(item.pdf_path); const filename = `playpro-${item.id}.pdf`; if (action === 'download') downloadDocument(pdf, filename); else if (await shareDocument(pdf, filename, item.title) === 'manual') toast.info('PDF baixado. Anexe o arquivo à conversa do WhatsApp.'); } catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) toast.error(e instanceof Error ? e.message : 'Documento indisponível'); } finally { setBusy(null); } }}>{action === 'download' ? <Download /> : <Share2 />}</Button>)}</div></li>)}</ul>
        {history.hasNextPage && <Button variant="outline" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>{history.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}</Button>}
      </TabsContent>
    </Tabs>
  </div>;
}