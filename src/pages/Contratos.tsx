import { FileText } from 'lucide-react';
import ContractHistoryItem, { type HistoryDoc } from '@/components/ContractHistoryItem';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MusicianDocumentEditor from '@/components/MusicianDocumentEditor';
import { useMusicianDocuments } from '@/hooks/useMusicianDocuments';

export default function Contratos() {
  const { history } = useMusicianDocuments();
  return <div className="space-y-6 max-w-4xl mx-auto">
    <header className="flex items-start gap-3"><FileText className="h-7 w-7 text-gold shrink-0" /><h1 className="text-2xl font-semibold">Contratos e Comprovantes</h1></header>
    <Tabs defaultValue="new"><TabsList className="w-full"><TabsTrigger value="new" className="flex-1">Novo documento</TabsTrigger><TabsTrigger value="history" className="flex-1">Histórico</TabsTrigger></TabsList>
      <TabsContent value="new" className="mt-6"><MusicianDocumentEditor /></TabsContent>
      <TabsContent value="history" className="mt-6 space-y-4">
        {history.isLoading && <p role="status">Carregando histórico…</p>}
        {history.error && <div role="alert"><p className="text-destructive">{history.error.message}</p><Button variant="outline" onClick={() => void history.refetch()}>Tentar novamente</Button></div>}
        {!history.isLoading && !history.error && !history.data?.pages.flat().length && <p className="text-muted-foreground">Nenhum documento salvo.</p>}
        <ul className="space-y-3">{history.data?.pages.flat().map(item => <ContractHistoryItem key={item.id} item={item as HistoryDoc} />)}</ul>
        {history.hasNextPage && <Button variant="outline" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>{history.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}</Button>}
      </TabsContent>
    </Tabs>
  </div>;
}