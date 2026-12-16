import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CheckCircle2, FileSpreadsheet, FileUp, Link2, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStatementImports } from '@/hooks/useStatementImports';
import { useExpenseCategories } from '@/hooks/useExpenseCategories';
import { builtinExpenseOptions } from '@/lib/expenseCategories';
import { formatCurrency } from '@/lib/calculations';
import { formatDateBR } from '@/lib/dateUtils';
import type { FinancialContext, StatementImportAnalysis, StatementImportItem } from '@/types/statementImport';
import { toast } from 'sonner';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const PAGE_SIZE = 10;

type Props = { open: boolean; onOpenChange: (open: boolean) => void; defaultContext: FinancialContext };

export default function StatementImportDialog({ open, onOpenChange, defaultContext }: Props) {
  const { analyze, confirm, ownAccountIdentifier: savedIdentifier } = useStatementImports();
  const { categories: customCategories } = useExpenseCategories();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'setup' | 'review'>('setup');
  const [context, setContext] = useState<FinancialContext>(defaultContext);
  const [identifier, setIdentifier] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<StatementImportAnalysis | null>(null);
  const [items, setItems] = useState<StatementImportItem[]>([]);
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setContext(defaultContext);
    setIdentifier(savedIdentifier);
    setStep('setup'); setFile(null); setAnalysis(null); setItems([]); setError(''); setPage(0);
  }, [open, defaultContext, savedIdentifier]);

  const categories = useMemo(() => [
    ...builtinExpenseOptions.map(option => ({ value: option.value, label: option.label })),
    { value: 'cache', label: 'Cachê' }, { value: 'aulas', label: 'Aulas' }, { value: 'freelance', label: 'Freelance' },
    ...customCategories.map(category => ({ value: category.name, label: category.name })),
  ], [customCategories]);

  const selected = items.filter(item => item.selected);
  const duplicates = items.filter(item => item.duplicate).length;
  const matches = items.filter(item => item.match && !item.duplicate).length;
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const visibleItems = items.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const updateItem = (id: string, patch: Partial<StatementImportItem>) => {
    setItems(current => current.map(item => item.id === id ? { ...item, ...patch } : item));
  };

  const chooseFile = (chosen: File | null) => {
    setError('');
    if (!chosen) { setFile(null); return; }
    if (!/\.(csv|ofx|txt)$/i.test(chosen.name)) { setFile(null); setError('Formato incompatível. Use .csv, .ofx ou .txt.'); return; }
    if (chosen.size <= 0 || chosen.size > MAX_FILE_BYTES) { setFile(null); setError('O arquivo deve ter entre 1 byte e 2 MB.'); return; }
    setFile(chosen);
  };

  const startAnalysis = async () => {
    if (!file) { setError('Selecione o extrato para continuar.'); return; }
    setError('');
    try {
      const result = await analyze.mutateAsync({ file, context, ownAccountIdentifier: identifier });
      setAnalysis(result); setItems(result.items); setPage(0); setStep('review');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível ler o extrato.'); }
  };

  const confirmImport = async () => {
    if (!analysis) return;
    if (!selected.length) { setError('Selecione ao menos uma movimentação para importar ou vincular.'); return; }
    const invalid = selected.find(item => !item.date || item.description.trim().length < 2 || !Number.isFinite(item.amount) || item.amount <= 0 || !item.category);
    if (invalid) { setError(`Revise data, descrição, valor e categoria da linha ${invalid.lineNumber}.`); return; }
    setError('');
    try {
      const { result } = await confirm.mutateAsync({ batchId: analysis.batch.id, items });
      toast.success('Extrato importado', { description: `${result.imported} movimentação(ões) gravada(s) e ${result.linked} vinculada(s), sem repetir os lançamentos existentes.` });
      onOpenChange(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível confirmar a importação.'); }
  };

  const busy = analyze.isPending || confirm.isPending;
  return (
    <Dialog open={open} onOpenChange={next => { if (!busy) onOpenChange(next); }}>
      <DialogContent className="statement-import-dialog flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-6xl flex-col overflow-hidden rounded-2xl p-0">
        <DialogHeader className="border-b border-border/70 px-5 py-5 pr-12 text-left sm:px-6">
          <DialogTitle className="flex items-center gap-2 text-xl"><FileUp className="h-5 w-5 text-gold" />Importar Extrato</DialogTitle>
          <DialogDescription>Revise cada movimentação antes de alterar seus lançamentos.</DialogDescription>
        </DialogHeader>

        {step === 'setup' ? (
          <div className="space-y-6 overflow-y-auto p-5 sm:p-6">
            <section className="space-y-3">
              <Label>Contexto do extrato</Label>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Contexto do extrato">
                {(['career', 'personal'] as const).map(value => (
                  <Button key={value} type="button" variant={context === value ? 'default' : 'outline'} aria-pressed={context === value} onClick={() => setContext(value)}>
                    {value === 'career' ? 'Carreira' : 'Pessoal (PF)'}
                  </Button>
                ))}
              </div>
            </section>
            <section className="space-y-2">
              <Label htmlFor="own-account-identifier">Identificador de conta própria <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id="own-account-identifier" value={identifier} maxLength={120} onChange={event => setIdentifier(event.target.value)} placeholder="CPF/CNPJ ou palavra-chave das suas contas" />
              <p className="text-xs leading-5 text-muted-foreground">Ajuda a reconhecer transferências entre suas contas. Fica salvo somente no histórico privado dos seus lotes.</p>
            </section>
            <section className="space-y-2">
              <Label htmlFor="statement-file">Arquivo do extrato</Label>
              <button type="button" className="flex min-h-40 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gold/35 bg-secondary/30 p-6 text-center transition-colors hover:bg-secondary/50" onClick={() => fileRef.current?.click()}>
                {file ? <FileSpreadsheet className="h-9 w-9 text-gold" /> : <FileUp className="h-9 w-9 text-gold" />}
                <span className="font-medium">{file ? file.name : 'Selecionar CSV, OFX ou TXT'}</span>
                <span className="text-xs text-muted-foreground">Até 2 MB e 500 movimentações</span>
              </button>
              <input ref={fileRef} id="statement-file" className="sr-only" type="file" accept=".csv,.ofx,.txt,text/csv,text/plain" onChange={event => chooseFile(event.target.files?.[0] ?? null)} />
            </section>
            <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-secondary/30 p-3 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />O arquivo é processado no servidor. Nenhum lançamento é salvo antes da sua revisão e confirmação.</div>
            {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button disabled={busy || !file} onClick={startAnalysis}>{analyze.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}{analyze.isPending ? 'Lendo e conciliando…' : 'Analisar extrato'}</Button>
            </div>
          </div>
        ) : analysis ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-4 overflow-y-auto p-4 sm:p-6">
              <section className="rounded-2xl border border-gold/20 bg-gold/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm text-muted-foreground">Período detectado</p><p className="font-semibold text-gold">{formatDateBR(analysis.batch.periodStart ?? '')} a {formatDateBR(analysis.batch.periodEnd ?? '')}</p></div><Badge variant="outline">{items.length} movimentações</Badge></div>
                <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl bg-background/50 p-3"><dt className="text-xs text-muted-foreground">Selecionadas</dt><dd className="mt-1 font-semibold">{selected.length}</dd></div>
                  <div className="rounded-xl bg-background/50 p-3"><dt className="text-xs text-muted-foreground">Entradas</dt><dd className="mt-1 font-semibold text-success">{formatCurrency(selected.filter(item => item.direction === 'in').reduce((sum, item) => sum + item.amount, 0))}</dd></div>
                  <div className="rounded-xl bg-background/50 p-3"><dt className="text-xs text-muted-foreground">Saídas</dt><dd className="mt-1 font-semibold text-destructive">{formatCurrency(selected.filter(item => item.direction === 'out').reduce((sum, item) => sum + item.amount, 0))}</dd></div>
                  <div className="rounded-xl bg-background/50 p-3"><dt className="text-xs text-muted-foreground">Ignoradas para revisão</dt><dd className="mt-1 font-semibold">{duplicates + matches}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-muted-foreground">Carreira: {selected.filter(item => item.context === 'career').length} · Pessoal: {selected.filter(item => item.context === 'personal').length} · {duplicates} possível(is) duplicata(s) · {matches} correspondência(s)</p>
              </section>
              {(analysis.warning || analysis.skippedRows > 0) && <div className="flex items-start gap-2 rounded-xl border border-gold/25 bg-gold/5 p-3 text-sm"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span>{analysis.warning}{analysis.skippedRows > 0 ? ` ${analysis.skippedRows} linha(s) sem movimentação válida foram ignoradas.` : ''}</span></div>}
              <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold">Revisão editável</h3><p className="text-xs text-muted-foreground">Novos itens vêm marcados. Duplicatas e correspondências vêm desmarcadas.</p></div><span className="text-xs text-muted-foreground">Página {page + 1} de {pageCount}</span></div>
              <div className="space-y-3">
                {visibleItems.map(item => (
                  <article key={item.id} className={`rounded-2xl border p-4 ${item.selected ? 'border-primary/30 bg-primary/5' : 'border-border/70 bg-secondary/20'}`}>
                    <div className="flex items-start gap-3">
                      <Checkbox aria-label={`Selecionar linha ${item.lineNumber}`} checked={item.selected} onCheckedChange={checked => updateItem(item.id, { selected: !!checked })} className="mt-1" />
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">Linha {item.lineNumber}</span>
                          {item.direction === 'in' ? <Badge className="bg-success/10 text-success"><ArrowDownLeft className="mr-1 h-3 w-3" />Entrada</Badge> : <Badge variant="destructive"><ArrowUpRight className="mr-1 h-3 w-3" />Saída</Badge>}
                          {item.ownTransfer && item.direction === 'out' && <Badge variant="outline" className="border-gold/40 text-gold">Conta própria · ponte vinculada</Badge>}
                          {item.duplicate && <Badge variant="outline" className="border-gold/40 text-gold">Possível duplicata</Badge>}
                          {item.match && <Badge variant="outline" className="border-primary/40 text-primary">Possível correspondência manual</Badge>}
                        </div>
                        {(item.duplicate || item.match) && <p className="text-xs leading-5 text-muted-foreground">{item.duplicate ? 'Possível duplicata de importação anterior; desmarcada por padrão.' : ''}{item.match ? ` ${item.match.label}. Vincule para manter somente o lançamento manual.` : ''}</p>}
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <div className="space-y-1"><Label htmlFor={`date-${item.id}`}>Data</Label><Input id={`date-${item.id}`} type="date" value={item.date} onChange={event => updateItem(item.id, { date: event.target.value })} /></div>
                          <div className="space-y-1 sm:col-span-2"><Label htmlFor={`description-${item.id}`}>Descrição</Label><Input id={`description-${item.id}`} maxLength={240} value={item.description} onChange={event => updateItem(item.id, { description: event.target.value })} /></div>
                          <div className="space-y-1"><Label htmlFor={`amount-${item.id}`}>Valor</Label><Input id={`amount-${item.id}`} type="number" min="0.01" step="0.01" value={item.amount} onChange={event => updateItem(item.id, { amount: Number(event.target.value) })} /></div>
                          <div className="space-y-1"><Label>Tipo</Label><Select value={item.direction} onValueChange={(value: 'in' | 'out') => updateItem(item.id, { direction: value })}><SelectTrigger aria-label={`Tipo da linha ${item.lineNumber}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="in">Entrada</SelectItem><SelectItem value="out">Saída</SelectItem></SelectContent></Select></div>
                          <div className="space-y-1"><Label>Destino</Label><Select value={item.context} onValueChange={(value: FinancialContext) => updateItem(item.id, { context: value })}><SelectTrigger aria-label={`Destino da linha ${item.lineNumber}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="career">Carreira</SelectItem><SelectItem value="personal">Pessoal (PF)</SelectItem></SelectContent></Select></div>
                          <div className="space-y-1 sm:col-span-2"><Label>Categoria</Label><Select value={item.category} onValueChange={value => updateItem(item.id, { category: value })}><SelectTrigger aria-label={`Categoria da linha ${item.lineNumber}`}><SelectValue /></SelectTrigger><SelectContent>{categories.map(category => <SelectItem key={category.value} value={category.value}>{category.label}</SelectItem>)}</SelectContent></Select></div>
                          {item.match && <div className="space-y-1 sm:col-span-2 lg:col-span-4"><Label>Tratamento</Label><Select value={item.action} onValueChange={(value: 'import' | 'link') => updateItem(item.id, { action: value })}><SelectTrigger aria-label={`Ação da linha ${item.lineNumber}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="link"><span className="flex items-center gap-2"><Link2 className="h-3 w-3" />Vincular ao lançamento existente</span></SelectItem><SelectItem value="import">Importar mesmo assim</SelectItem></SelectContent></Select></div>}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {pageCount > 1 && <div className="flex items-center justify-center gap-2"><Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(value => value - 1)}>Anterior</Button><span className="text-sm">{page + 1} / {pageCount}</span><Button variant="outline" size="sm" disabled={page >= pageCount - 1} onClick={() => setPage(value => value + 1)}>Próxima</Button></div>}
              {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            </div>
            <div className="flex flex-col gap-3 border-t border-border/70 bg-background/95 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-muted-foreground"><CheckCircle2 className="mr-1 inline h-4 w-4 text-success" />Vincular não cria outro lançamento e não muda os totais existentes.</p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row"><Button variant="outline" disabled={busy} onClick={() => { setStep('setup'); setError(''); }}>Voltar</Button><Button disabled={busy} onClick={confirmImport}>{confirm.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{confirm.isPending ? 'Salvando lote…' : `Confirmar ${selected.length} selecionada(s)`}</Button></div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
