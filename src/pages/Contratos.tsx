import { FileText } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import ContractHistoryItem, { type HistoryDoc } from '@/components/ContractHistoryItem';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MusicianDocumentEditor from '@/components/MusicianDocumentEditor';
import { useMusicianDocuments } from '@/hooks/useMusicianDocuments';

export default function Contratos() {
  const { history } = useMusicianDocuments();
  const [params, setParams] = useSearchParams();
  const docs = history.data?.pages.flat() ?? [];
  const tab = params.get('aba') ?? (docs.length ? 'history' : 'new');
  const setTab = (v: string) => setParams(p => { p.set('aba', v); return p; }, { replace: true });
  return <div className="space-y-6 max-w-4xl mx-auto">
    <header className="flex items-start gap-3"><FileText className="h-7 w-7 text-gold shrink-0" /><div><h1 className="text-2xl font-semibold">Contratos e Comprovantes</h1><p className="text-sm text-muted-foreground">Em “Meus contratos” você sobe o contrato assinado e envia pelo WhatsApp.</p></div></header>
    <Tabs value={tab} onValueChange={setTab}><TabsList className="w-full"><TabsTrigger value="history" className="flex-1">Meus contratos{docs.length ? ` (${docs.length})` : ''}</TabsTrigger><TabsTrigger value="new" className="flex-1">Novo documento</TabsTrigger></TabsList>
      <TabsContent value="new" className="mt-6"><MusicianDocumentEditor onSaved={() => setTab('history')} /></TabsContent>
      <TabsContent value="history" className="mt-6 space-y-4">
        {history.isLoading && <p role="status">Carregando contratos…</p>}
        {history.error && <div role="alert"><p className="text-destructive">{history.error.message}</p><Button variant="outline" onClick={() => void history.refetch()}>Tentar novamente</Button></div>}
        {!history.isLoading && !history.error && !docs.length && <div className="dashboard-block p-4 space-y-3"><p className="text-muted-foreground">Nenhum documento salvo ainda. Crie e salve um contrato para subir a versão assinada e enviar pelo WhatsApp.</p><Button className="rounded-lg" onClick={() => setTab('new')}>Criar contrato</Button></div>}
        <ul className="space-y-3">{docs.map(item => <ContractHistoryItem key={item.id} item={item as HistoryDoc} />)}</ul>
        {history.hasNextPage && <Button variant="outline" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>{history.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}</Button>}
      </TabsContent>
    </Tabs>
  </div>;
}
