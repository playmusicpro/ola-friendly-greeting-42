import { useState } from 'react';
import { FileClock, FileUp, Loader2, Undo2 } from 'lucide-react';
import StatementImportDialog from '@/components/StatementImportDialog';
import CollapsibleSection from '@/components/CollapsibleSection';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useStatementImports } from '@/hooks/useStatementImports';
import { formatDateBR } from '@/lib/dateUtils';
import type { FinancialContext } from '@/types/statementImport';
import { toast } from 'sonner';

const statusLabels = { processing: 'Processando', preview: 'Aguardando revisão', confirmed: 'Confirmada', undone: 'Desfeita', failed: 'Falhou' } as const;

export default function StatementImportCenter({ context }: { context: FinancialContext }) {
  const { batches, isLoading, error, undo } = useStatementImports();
  const [open, setOpen] = useState(false);
  const [undoOpen, setUndoOpen] = useState(false);
  const latestConfirmed = batches.find(batch => batch.status === 'confirmed');

  const undoLatest = async () => {
    if (!latestConfirmed) return;
    try {
      const { result } = await undo.mutateAsync(latestConfirmed.id);
      toast.success('Última importação desfeita', { description: `${result.expenses + result.incomes} lançamento(s) do lote foram removidos. Registros manuais e vínculos foram preservados.` });
      setUndoOpen(false);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : 'Não foi possível desfazer a importação.'); }
  };

  return (
    <>
      <CollapsibleSection
        title="Importações de Extrato"
        icon={FileClock}
        summary={latestConfirmed ? `Última: ${latestConfirmed.fileName} · ${latestConfirmed.importedCount} importada(s)` : 'CSV, OFX ou TXT · revisão antes de salvar'}
        actions={<div className="flex flex-wrap justify-end gap-2"><Button size="sm" onClick={() => setOpen(true)}><FileUp className="mr-2 h-4 w-4" />Importar Extrato</Button>{latestConfirmed && <Button size="sm" variant="outline" onClick={() => setUndoOpen(true)}><Undo2 className="mr-2 h-4 w-4" /><span className="hidden sm:inline">Desfazer última importação</span><span className="sm:hidden">Desfazer</span></Button>}</div>}
      >
        {isLoading ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando histórico…</p> : error ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar o histórico de importações.</p> : batches.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum extrato enviado. O histórico e a reversão por lote aparecerão aqui.</p> : (
          <div className="space-y-2">
            {batches.map(batch => <div key={batch.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-secondary/25 p-3">
              <div className="min-w-0"><p className="truncate text-sm font-medium">{batch.fileName}</p><p className="text-xs text-muted-foreground">{formatDateBR(batch.createdAt.slice(0, 10))} · {batch.context === 'career' ? 'Carreira' : 'Pessoal (PF)'} · {batch.totalRows} linha(s)</p></div>
              <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">{batch.importedCount} importada(s) · {batch.linkedCount} vinculada(s)</span><Badge variant={batch.status === 'confirmed' ? 'default' : 'outline'}>{statusLabels[batch.status]}</Badge></div>
            </div>)}
          </div>
        )}
      </CollapsibleSection>
      <StatementImportDialog open={open} onOpenChange={setOpen} defaultContext={context} />
      <AlertDialog open={undoOpen} onOpenChange={setUndoOpen}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Desfazer última importação?</AlertDialogTitle><AlertDialogDescription>Somente os lançamentos criados pelo lote “{latestConfirmed?.fileName}” serão removidos. Lançamentos manuais, outros lotes e vínculos de conciliação não serão afetados.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={undo.isPending}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={undo.isPending} onClick={event => { event.preventDefault(); void undoLatest(); }}>{undo.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Desfazer importação</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
