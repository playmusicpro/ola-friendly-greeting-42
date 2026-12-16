import { calculateProLabore, isProLaboreCategory } from '@/lib/expenseCategories';
import { PiggyBank, Home as HomeIcon, TrendingDown, TrendingUp, AlertTriangle, Plus, Trash2, ArrowUp, ArrowDown, Edit, Pencil } from "lucide-react";
import { FixedExpenseForm } from '@/components/FixedExpenseForm';
import type { FixedExpense, GeneralExpense, Show, ShowMusician } from '@/types';
import { ShowForm } from '@/components/ShowForm';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useFinancialData } from "@/hooks/useFinancialData";
import { useToast } from "@/hooks/use-toast";
import { showOutstanding, showCashReceipts, formatCurrency, formatPercentage } from "@/lib/calculations";
import { calculateFinancialPeriod, financePeriodLabels } from '@/lib/financialPeriod';
import { useFinancePeriod } from '@/hooks/useFinancePeriod';
import FinancePeriodOverview from '@/components/FinancePeriodOverview';
import { ExpenseForm } from "@/components/ExpenseForm";
import { useExpenseCategories } from "@/hooks/useExpenseCategories";
import { PiggyBankForm } from "@/components/PiggyBankForm";
import { PiggyBankTransactionForm } from "@/components/PiggyBankTransactionForm";
import { formatDateBR } from "@/lib/dateUtils";
import { useState } from "react";
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FinancialGoals from '@/components/FinancialGoals';
import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog';
import CollapsibleSection from '@/components/CollapsibleSection';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { MusicianReceiptActions } from '@/components/MusicianReceiptActions';
import { toast as notify } from 'sonner';
import StatementImportCenter from '@/components/StatementImportCenter';
import type { FinancialContext } from '@/types/statementImport';

const Financas = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    shows, showMusicians, setMusicianPaid, deleteShowMusician, setShowSettled, expenses, fixedExpenses, incomes, saveFixedExpense, updateShow,
    generalExpenses, piggyBanks, goalMovements, deleteFixedExpense, setFixedExpenseActive, financialErrors = [], isFinancialLoading,
    addGeneralExpense, updateGeneralExpense, deleteGeneralExpense,
    addPiggyBank, addToPiggyBank, withdrawFromPiggyBank, deletePiggyBank,
  } = useFinancialData();

  const [musicianToDelete, setMusicianToDelete] = useState<ShowMusician | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ kind: 'expense' | 'piggy' | 'fixed'; id: string; nome: string } | null>(null);
  const [busyFixedId, setBusyFixedId] = useState<string | null>(null);
  const [showFixedForm, setShowFixedForm] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Show | undefined>();
  const [editingFixed, setEditingFixed] = useState<FixedExpense | undefined>();
  const { categories: customCategories } = useExpenseCategories();
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<GeneralExpense | undefined>();
  const [showPiggyForm, setShowPiggyForm] = useState(false);
  const [transactionPiggyId, setTransactionPiggyId] = useState<string | null>(null);
  const [transactionType, setTransactionType] = useState<'deposito' | 'retirada'>('deposito');

  const { period, setPeriod } = useFinancePeriod();
  const [view, setView] = useState<FinancialContext>('career');
  const contextExpenses = expenses.filter(expense => (expense.financialContext ?? 'career') === view);
  const contextGeneralExpenses = generalExpenses.filter(expense => (expense.financialContext ?? 'career') === view);
  const contextIncomes = incomes.filter(income => (income.financialContext ?? 'career') === view);
  const financialInput = {
    shows: view === 'career' ? shows : [], expenses: contextExpenses,
    fixedExpenses: view === 'career' ? fixedExpenses : [], incomes: contextIncomes,
    goalMovements: view === 'career' ? goalMovements : [], piggyBanks: view === 'career' ? piggyBanks : [],
    generalExpenses: contextGeneralExpenses, customCategories, includeInternalTransfers: view === 'personal',
  };
  const monthly = calculateFinancialPeriod(financialInput, period);
  const periodLabel = financePeriodLabels[period];
  const periodShows = monthly.selectedShows;
  const totalFixas = monthly.despesasFixas;
  const [category, setCategory] = useState("todos");
  const filteredExpenses = contextGeneralExpenses.filter(exp => exp.data >= monthly.start && exp.data <= monthly.end && (category === "todos" || exp.categoria === category));
  const totalFilteredExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.valor, 0);
  const totalPiggyBanks = piggyBanks.reduce((sum, pb) => sum + pb.valorAtual, 0);
  const dre = monthly.dre;

  const selectedPiggy = piggyBanks.find(pb => pb.id === transactionPiggyId);

  return (
    <div className="finance-page space-y-6">
      <ConfirmDeleteDialog open={!!musicianToDelete} itemName={musicianToDelete ? `o cachê de ${musicianToDelete.name}` : undefined} description={musicianToDelete?.paid ? 'Este cachê está pago: o valor será retirado das despesas do mês e do show.' : 'Esta ação não pode ser desfeita.'} onCancel={() => setMusicianToDelete(null)} onConfirm={async () => { const m = musicianToDelete; setMusicianToDelete(null); if (m && await deleteShowMusician(m)) toast({ title: 'Cachê excluído', description: m.paid ? 'Valor retirado das despesas.' : undefined }); }} />
      <ConfirmDeleteDialog open={!!pendingDelete} itemName={pendingDelete?.nome} description={pendingDelete?.kind === 'fixed' ? 'Esta despesa fixa será removida permanentemente. Os lançamentos históricos já registrados serão preservados. Esta ação não pode ser desfeita.' : undefined} onCancel={() => setPendingDelete(null)} onConfirm={async () => {
        const item = pendingDelete; setPendingDelete(null); if (!item) return;
        if (item.kind === 'fixed') {
          setBusyFixedId(item.id);
          try { if (await deleteFixedExpense(item.id)) notify.success('Despesa fixa excluída com sucesso'); }
          finally { setBusyFixedId(null); }
          return;
        }
        const ok = item.kind === 'expense' ? await deleteGeneralExpense(item.id) : await deletePiggyBank(item.id);
        if (ok !== false) toast({ title: item.kind === 'expense' ? "Gasto removido" : "Cofrinho removido" });
      }} />
      <ShowForm open={!!editingPayment} onOpenChange={open => { if (!open) setEditingPayment(undefined); }} initialData={editingPayment} onSubmit={data => editingPayment ? updateShow(editingPayment.id, data) : false} />
      <FixedExpenseForm open={showFixedForm} onOpenChange={setShowFixedForm} initialData={editingFixed} onSubmit={async data => { const ok = await saveFixedExpense(data, editingFixed?.id); if (ok) toast({ title: 'Despesa fixa salva' }); return ok; }} />
      <ExpenseForm
        key={editingExpense?.id ?? 'novo'}
        open={showExpenseForm}
        onOpenChange={(open) => { setShowExpenseForm(open); if (!open) setEditingExpense(undefined); }}
        initialData={editingExpense}
        onSubmit={async (data) => {
          const payload = { ...data, financialContext: editingExpense?.financialContext ?? view };
          const ok = editingExpense ? await updateGeneralExpense(editingExpense.id, payload) : await addGeneralExpense(payload);
          if (ok === false) return;
          toast({ title: editingExpense ? "Gasto atualizado!" : "Gasto registrado!", description: "O gasto foi salvo com sucesso." });
          setEditingExpense(undefined);
        }}
      />
      <PiggyBankForm
        open={showPiggyForm}
        onOpenChange={setShowPiggyForm}
        onSubmit={(data) => {
          addPiggyBank(data);
          toast({ title: "Cofrinho criado!", description: "Seu cofrinho foi salvo." });
        }}
      />
      <PiggyBankTransactionForm
        open={!!transactionPiggyId}
        onOpenChange={(open) => { if (!open) setTransactionPiggyId(null); }}
        onSubmit={async (valor) => {
          if (!transactionPiggyId) return false;
          if (transactionType === 'deposito') {
            if (!await addToPiggyBank(transactionPiggyId, valor)) return false;
            toast({ title: "Depósito realizado!", description: `${formatCurrency(valor)} adicionado.` });
          } else {
            if (!await withdrawFromPiggyBank(transactionPiggyId, valor)) return false;
            toast({ title: "Retirada realizada!", description: `${formatCurrency(valor)} retirado.` });
          }
          setTransactionPiggyId(null);
        }}
        tipo={transactionType}
        piggyBankName={selectedPiggy?.nome || ''}
      />

      {/* Header */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-semibold">Finanças</h1><p className="mt-1 text-xs text-muted-foreground">{view === 'career' ? 'Shows, receitas e custos da atividade musical' : 'Receitas e despesas da vida pessoal'}</p></div>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Visão financeira">
          {(['career', 'personal'] as const).map(value => <Button key={value} size="sm" variant={view === value ? 'default' : 'outline'} aria-pressed={view === value} onClick={() => setView(value)}>{value === 'career' ? 'Carreira' : 'Pessoal (PF)'}</Button>)}
        </div>
      </div>

      {financialErrors.length > 0 && <p role="alert" className="text-sm text-destructive">Alguns dados não carregaram ({financialErrors.join(', ')}). O restante já está atualizado.</p>}
    {isFinancialLoading ? <p role="status" className="text-muted-foreground">Carregando dados financeiros…</p> : <FinancePeriodOverview input={financialInput} totals={monthly} period={period} onPeriodChange={setPeriod} />}
      {view === 'career' && (() => { const pl = calculateProLabore(contextGeneralExpenses, monthly.start, monthly.end); return <section aria-label="Pró-labore" className="dashboard-block p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="text-base font-semibold">Pró-labore</h2><p className="text-xs text-muted-foreground">Calculado automaticamente pelas despesas na categoria Pró-labore · {periodLabel}</p></div><p className="text-2xl font-bold text-gold">{formatCurrency(pl.total)}</p></div><p className="mt-2 text-sm text-muted-foreground">{pl.count ? `Você retirou ${formatCurrency(pl.total)} para si em ${pl.count} ${pl.count === 1 ? 'lançamento' : 'lançamentos'}.` : 'Nenhuma retirada no período. Lance um gasto na categoria Pró-labore para registrar.'}</p></section>; })()}
      <StatementImportCenter context={view} />
      <section className="space-y-6" aria-label="Gestão financeira">
        <div><h2 className="text-lg font-semibold">Lançamentos e Pagamentos</h2><p className="text-xs text-muted-foreground">{periodLabel}</p></div>

        {/* Gastos Gerais */}
        <div className="space-y-6">
          <CollapsibleSection
            title="Cachês e Pagamentos"
            icon={TrendingUp}
            summary={`${periodShows.length} show(s) · ${formatCurrency(monthly.projecaoCaixa)} a receber`}
            contentClassName="space-y-1"
          >
            {periodShows.length === 0 && <p className="py-3 text-sm text-muted-foreground">Nenhum show no período</p>}
            {periodShows.map(show => { const paid = showOutstanding(show) === 0; const team = showMusicians.filter(m => m.showId === show.id); return (
              <div key={show.id} className="py-3 border-b border-border last:border-b-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold break-words">{show.title || show.local}</h3><p className="text-xs text-muted-foreground">{formatDateBR(show.date)} · {show.realizado ? 'Realizado' : 'Agendado'}</p><p className="text-sm mt-1">Recebido: {formatCurrency(showCashReceipts(show).reduce((sum, receipt) => sum + receipt.amount, 0))} · Restante: {formatCurrency(showOutstanding(show))}</p>{!show.cashTracking && <p className="text-xs text-muted-foreground mt-1">Registro anterior · pagamentos a conferir</p>}</div>
                  <div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className={paid ? 'border-success/40 bg-success/10 text-success' : 'border-gold/40 bg-gold/10 text-gold'}>{paid ? 'Pago' : 'A Receber'}</Badge><Switch checked={paid} aria-label={`Status de recebimento de ${show.title || show.local}`} className={paid ? 'data-[state=checked]:bg-success' : 'data-[state=unchecked]:bg-gold/60'} onCheckedChange={async value => { if (await setShowSettled(show.id, value)) toast({ title: value ? 'Cachê marcado como pago' : 'Cachê voltou para A Receber' }); }} /><Button variant="outline" size="sm" onClick={() => setEditingPayment(show)}>Editar</Button></div></div>
                {team.map(m => <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary/40 p-3 ml-0 sm:ml-4"><div className="min-w-0"><p className="text-sm font-medium break-words">{m.name}{m.instrument ? ` · ${m.instrument}` : ''}</p><p className="text-xs text-muted-foreground">Cachê {formatCurrency(m.cache)}</p></div><div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className={m.paid ? 'border-success/40 bg-success/10 text-success' : 'border-gold/40 bg-gold/10 text-gold'}>{m.paid ? 'Pago' : 'A Pagar'}</Badge><Switch checked={m.paid} aria-label={`Pagamento de ${m.name}`} className={m.paid ? 'data-[state=checked]:bg-success' : 'data-[state=unchecked]:bg-gold/60'} onCheckedChange={async value => { if (m.id && await setMusicianPaid(m.id, value)) toast({ title: value ? `Cachê de ${m.name} lançado nos gastos` : `Cachê de ${m.name} retirado dos gastos` }); }} /><MusicianReceiptActions show={show} musician={m} /><Button size="icon" variant="ghost" className="text-destructive" aria-label={`Excluir cachê de ${m.name}`} onClick={() => setMusicianToDelete(m)}><Trash2 className="h-4 w-4" /></Button></div></div>)}
              </div>); })}
          </CollapsibleSection>

          <CollapsibleSection
            title="Gastos Gerais"
            icon={TrendingDown}
            summary={`${filteredExpenses.length} gasto(s) · ${formatCurrency(totalFilteredExpenses)}`}
            actions={<Button className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2" onClick={() => setShowExpenseForm(true)}><Plus className="h-4 w-4" /><span className="hidden sm:inline">Adicionar Gasto</span><span className="sm:hidden">Gasto</span></Button>}
          >
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger aria-label="Filtrar gastos por categoria" className="finance-category-filter mb-5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os gastos</SelectItem>
                <SelectItem value="outros">Gastos Gerais</SelectItem>
                <SelectItem value="combustivel">Combustível</SelectItem>
                <SelectItem value="alimentacao">Alimentação</SelectItem>
                <SelectItem value="equipamentos">Equipamentos</SelectItem>
                <SelectItem value="musicos">Músicos</SelectItem>
                <SelectItem value="roupas">Visual e cuidados pessoais</SelectItem>
                <SelectItem value="transporte">Transporte</SelectItem>
                <SelectItem value="manutencao">Manutenção</SelectItem>
                {customCategories.map(c => <SelectItem key={c.id} value={c.name}><span className="flex items-center gap-2"><i className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} aria-hidden="true" />{c.name}</span></SelectItem>)}
              </SelectContent>
            </Select>
            {filteredExpenses.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <TrendingDown className="h-16 w-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg">Nenhum gasto registrado</p>
                <p className="text-sm mt-2">Clique em "Adicionar Gasto" para começar</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredExpenses.map(exp => (
                  <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 p-4 bg-secondary/50 rounded-xl border border-border">
                    <div>
                      <p className="font-medium">{exp.descricao}</p>
                      <p className="text-xs text-muted-foreground">{formatDateBR(exp.data)} • {exp.categoria}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-semibold text-destructive">{formatCurrency(exp.valor)}</span>
                      <Button size="icon" variant="ghost" disabled={!!exp.origin} title={exp.origin ? 'Gerencie este pagamento pelo status do show' : 'Editar gasto'} aria-label={`Editar ${exp.descricao}`} onClick={() => { setEditingExpense(exp); setShowExpenseForm(true); }}>
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button size="icon" variant="ghost" disabled={!!exp.origin} title={exp.origin ? 'Gerencie este pagamento pelo status do show' : undefined} aria-label={`Excluir ${exp.descricao}`} onClick={() => setPendingDelete({ kind: 'expense', id: exp.id, nome: exp.descricao })}>
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filteredExpenses.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gold/20">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total da seleção</span>
                  <span className="text-2xl font-bold text-destructive">{formatCurrency(totalFilteredExpenses)}</span>
                </div>
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="Despesas Fixas"
            icon={HomeIcon}
            summary={`${fixedExpenses.length} despesa(s) · ${formatCurrency(totalFixas)} no período`}
            actions={<Button onClick={() => { setEditingFixed(undefined); setShowFixedForm(true); }}><Plus className="h-4 w-4 sm:mr-2" />Adicionar</Button>}
          >
            <div className="space-y-3">
              {fixedExpenses.map(exp => (
                <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 p-4 bg-secondary rounded-lg">
                  <div className="min-w-0">
                    <p className="font-medium">{exp.description}</p>
                    <p className="text-sm text-muted-foreground">Vence dia {exp.dueDay} • {exp.active === false ? 'Inativa' : 'Ativa'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold text-destructive">{formatCurrency(exp.amount)}</span>
                    <Button size="icon" variant="ghost" disabled={busyFixedId === exp.id} title="Editar despesa fixa" aria-label={`Editar ${exp.description}`} onClick={() => { setEditingFixed(exp); setShowFixedForm(true); }}><Edit className="h-4 w-4" /></Button>
                    <Switch checked={exp.active !== false} disabled={busyFixedId === exp.id} aria-label={`Ativar ou desativar ${exp.description}`} onCheckedChange={async active => {
                      setBusyFixedId(exp.id);
                      try { if (await setFixedExpenseActive(exp.id, active)) notify.success(active ? 'Despesa fixa ativada' : 'Despesa fixa desativada'); }
                      finally { setBusyFixedId(null); }
                    }} />
                    <Button size="icon" variant="ghost" className="text-destructive" disabled={busyFixedId === exp.id} title="Excluir despesa fixa" aria-label={`Excluir despesa fixa ${exp.description}`} onClick={() => setPendingDelete({ kind: 'fixed', id: exp.id, nome: exp.description })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-6 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total no período</span>
                <span className="text-2xl font-bold text-destructive">{formatCurrency(totalFixas)}</span>
              </div>
            </div>
          </CollapsibleSection>

        </div>

        {/* Cofrinhos */}
        <div className="space-y-6">
          <div><h2 className="text-lg font-semibold">Planejamento</h2><p className="text-xs text-muted-foreground">Metas e cofrinhos · saldos atuais para movimentação</p></div>
          <FinancialGoals />
          <Card className="dashboard-block p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-lg bg-gold/10"><PiggyBank className="h-6 w-6 text-gold" /></div>
                <div>
                  <h2 className="text-xl font-semibold">Cofrinhos</h2>
                  <p className="text-sm text-muted-foreground">Reservas financeiras</p>
                </div>
              </div>
              <Button className="bg-gold text-accent-foreground hover:bg-gold/90 gap-2" onClick={() => setShowPiggyForm(true)}>
                <Plus className="h-4 w-4" />
                Novo Cofrinho
              </Button>
            </div>

            {piggyBanks.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <PiggyBank className="h-16 w-16 mx-auto mb-4 opacity-30 text-gold" />
                <p className="text-lg">Nenhum cofrinho criado</p>
                <p className="text-sm mt-2">Crie seu primeiro cofrinho para guardar dinheiro</p>
              </div>
            ) : (
              <div className="space-y-4">
                {piggyBanks.map(pb => (
                  <div key={pb.id} className="p-5 rounded-xl border bg-card">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-lg">{pb.nome}</h3>
                      <Button size="icon" variant="ghost" aria-label={`Excluir ${pb.nome}`} onClick={() => setPendingDelete({ kind: 'piggy', id: pb.id, nome: pb.nome })}>
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                    <p className="text-3xl font-bold text-gold mb-3">{formatCurrency(pb.valorAtual)}</p>
                    {pb.objetivo && (
                      <div className="mb-3">
                        <Progress value={(pb.valorAtual / pb.objetivo) * 100} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1">Objetivo: {formatCurrency(pb.objetivo)} • {formatPercentage((pb.valorAtual / pb.objetivo) * 100)}</p>
                      </div>
                    )}
                    {isProLaboreCategory(pb.nome) ? <p className="text-xs text-muted-foreground">Pró-labore é calculado pelas despesas da categoria Pró-labore; depósitos e retiradas manuais ficam bloqueados.</p> : <div className="flex gap-2">
                      <Button size="sm" className="gap-1" onClick={() => { setTransactionPiggyId(pb.id); setTransactionType('deposito'); }}>
                        <ArrowUp className="h-3 w-3" /> Depositar
                      </Button>
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => { setTransactionPiggyId(pb.id); setTransactionType('retirada'); }}>
                        <ArrowDown className="h-3 w-3" /> Retirar
                      </Button>
                    </div>}
                    {pb.historico.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-border space-y-2">
                        {pb.historico.slice(-3).map(h => (
                          <div key={h.id} className="flex justify-between text-sm">
                            <span className="text-muted-foreground">{formatDateBR(h.data)}</span>
                            <span className={h.tipo === 'deposito' ? 'text-success' : 'text-destructive'}>
                              {h.tipo === 'deposito' ? '+' : '-'}{formatCurrency(h.valor)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <div className="mt-4 pt-4 border-t border-gold/20">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Total guardado</span>
                    <span className="text-2xl font-bold text-gold">{formatCurrency(totalPiggyBanks)}</span>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
      {/* DRE Simplificado */}
      <Card className="dashboard-block p-4 sm:p-6 border-gold/20">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-gold/10">
            <TrendingUp className="h-6 w-6 text-gold" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">DRE Simplificado</h2>
            <p className="text-xs text-muted-foreground">{periodLabel}</p>
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-background/50 rounded-xl border border-border">
            <div>
              <p className="text-sm text-muted-foreground">Receita Bruta</p>
              <p className="text-xs text-muted-foreground mt-1">Sinais e pagamentos recebidos</p>
            </div>
            <span className="text-2xl font-bold text-success">{formatCurrency(dre.receitaBruta)}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-background/50 rounded-xl border border-border">
            <div>
              <p className="text-sm text-muted-foreground">Custos Diretos</p>
              <p className="text-xs text-muted-foreground mt-1">Gastos relacionados aos shows</p>
            </div>
            <span className="text-2xl font-bold text-destructive">-{formatCurrency(dre.custosDirectos)}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-background/50 rounded-xl border border-border">
            <div>
              <p className="text-sm text-muted-foreground">Despesas Fixas e Saídas Avulsas</p>
              <p className="text-xs text-muted-foreground mt-1">Aluguel, pensão, parcelas, etc.</p>
            </div>
            <span className="text-2xl font-bold text-destructive">-{formatCurrency(dre.despesasFixas)}</span>
          </div>
          <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-4"><span>Margem de Contribuição</span><strong>{formatCurrency(monthly.margemContribuicao)}</strong></div>
          <div className="flex flex-wrap justify-between gap-3"><span>Aportes líquidos em Metas</span><strong>{formatCurrency(monthly.aportesMetas)}</strong></div>
          <div className="h-px bg-gold/20 my-4"></div>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 bg-gradient-to-r from-primary/10 to-gold/10 rounded-xl border-2 border-gold/30">
            <div>
              <p className="font-semibold text-lg">Lucro Líquido Real</p>
              <p className="text-xs text-muted-foreground mt-1">Lucro líquido do período</p>
            </div>
            <div className="text-right">
              <p className={`text-2xl font-bold ${dre.resultadoOperacional >= 0 ? 'text-success' : 'text-destructive'}`}>
                {formatCurrency(dre.resultadoOperacional)}
              </p>
              <p className="text-sm text-muted-foreground mt-1">Margem: {formatPercentage(dre.margemFinal)}</p>
            </div>
          </div>
          {dre.margemFinal < 0 && (
            <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <p className="text-sm text-destructive font-medium">Atenção: Suas despesas superaram sua receita neste período</p>
            </div>
          )}
        </div>
      </Card>

          <Card className="dashboard-block p-4 sm:p-6">
            <h2 className="text-lg font-semibold">Receitas e análises</h2>
            <p className="mt-1 text-sm text-muted-foreground">Consulte receitas e relatórios detalhados</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={() => navigate('/receitas')}>Gerenciar Receitas</Button>
              <Button variant="outline" onClick={() => navigate('/panorama')}>Panorama Visual</Button>
              <Button variant="outline" onClick={() => navigate('/analises')}>Análise por Evento</Button>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Financas;
