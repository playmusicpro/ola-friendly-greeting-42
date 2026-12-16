import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Clock, PiggyBank, Target, ArrowUpRight, AlertTriangle, Receipt } from 'lucide-react';
import { useFinancialData } from '@/hooks/useFinancialData';
import { calculateGoalProgress, calculateMonthlyFinancials, formatCurrency, formatPercentage, generateAlerts } from '@/lib/calculations';
import { PRIVATE_CURRENCY } from '@/lib/dashboardFinancialCharts';
import { formatDateBR } from '@/lib/dateUtils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import CollapsibleSection from '@/components/CollapsibleSection';
import { useFinancialAccount } from '@/contexts/FinancialAccountContext';

const EXPENSE_LABELS: Record<string, string> = { combustivel: 'Combustível', roupas: 'Visual e cuidados pessoais', equipamentos: 'Equipamentos', alimentacao: 'Alimentação', transporte: 'Transporte', manutencao: 'Manutenção', musicos: 'Músicos', outros: 'Outros' };

export default function DashboardOperations({ hidden = false, goalOnly = false, afterEvents }: { hidden?: boolean; goalOnly?: boolean; afterEvents?: ReactNode }) {
  const navigate = useNavigate();
  const { account } = useFinancialAccount();
  const { shows, expenses, fixedExpenses, incomes, events, goals, generalExpenses, piggyBanks, goalMovements } = useFinancialData();
  const recentExpenses = generalExpenses.filter(expense => (expense.financialContext ?? 'career') === account);
  const contextExpenses = expenses.filter(expense => (expense.financialContext ?? 'career') === account);
  const contextIncomes = incomes.filter(income => (income.financialContext ?? 'career') === account);
  const now = new Date();
  const money = (value: number) => hidden ? PRIVATE_CURRENCY : formatCurrency(value);
  const monthly = calculateMonthlyFinancials(shows, contextExpenses, fixedExpenses, contextIncomes, now, { goalMovements, piggyBanks });
  const alerts = account === 'career' ? generateAlerts(shows, monthly.dre) : [];
  const upcomingEvents = events.filter(event => !event.realizado && new Date(`${event.date}T${event.startTime}`) > now)
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)).slice(0, 3);
  const activeGoal = account === 'career' ? goals.at(-1) : undefined;
  const activeProgress = activeGoal ? calculateGoalProgress(activeGoal, shows, contextIncomes, now) : null;

  if (goalOnly) return activeGoal && activeProgress ? <CollapsibleSection
      title="Meta Atual"
      icon={Target}
      summary={<>{activeGoal.nome} · {money(activeProgress.realizado)} de {money(activeGoal.valorMeta)}</>}
      actions={<Button size="icon" variant="ghost" aria-label="Gerenciar meta" onClick={() => navigate('/financas')}><ArrowUpRight className="h-5 w-5" /></Button>}
      contentClassName="space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2"><Badge variant="outline">{activeGoal.periodo}</Badge><span className="text-gold font-semibold">{hidden ? '•••' : formatPercentage(activeProgress.progressoPercentual)}</span></div>
      <Progress value={hidden ? 0 : activeProgress.progressoPercentual} className="h-2" />
      <p className="text-xs text-muted-foreground">Faltam {money(activeProgress.restante)}</p>
    </CollapsibleSection> : null;
  return <>
    {alerts.length > 0 && <section aria-label="Alertas" className="space-y-3">{alerts.map(alert => <Alert key={alert.id} className={alert.type === 'danger' ? 'border-destructive/30 bg-destructive/5' : 'border-gold/20 bg-gold/5'}><AlertTriangle className="h-4 w-4" /><AlertDescription>{alert.message}</AlertDescription></Alert>)}</section>}
    <section aria-labelledby="upcoming-events-title" className="dashboard-block space-y-3">
      <div className="flex items-center justify-between gap-3"><h2 id="upcoming-events-title" className="flex items-center gap-2 dashboard-block-title"><CalendarDays className="h-5 w-5 shrink-0" />Próximos Eventos</h2><Button size="icon" variant="ghost" aria-label="Abrir Agenda" onClick={() => navigate('/agenda')}><ArrowUpRight className="h-5 w-5" /></Button></div>
      {upcomingEvents.length === 0 && <p className="text-sm text-muted-foreground">Nenhum evento futuro agendado</p>}
      {upcomingEvents.map(event => <Card key={event.id} className="dashboard-block p-0"><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold break-words">{event.title}</h3><p className="flex flex-wrap items-center gap-1.5 mt-2 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{formatDateBR(event.date)} às {event.startTime}</p>{event.local && <p className="mt-1 text-xs text-muted-foreground break-words">{event.local}</p>}</div><Badge variant="outline" className="shrink-0">{event.tipo}</Badge></div></CardContent></Card>)}
    </section>
    {afterEvents}
    <CollapsibleSection
      title={account === 'career' ? 'Gastos Recentes' : 'Gastos Pessoais Recentes'}
      icon={Receipt}
      summary={`${recentExpenses.length} gasto(s) registrado(s)`}
      actions={<Button size="icon" variant="ghost" aria-label="Ver todos os gastos" onClick={() => navigate('/financas')}><ArrowUpRight className="h-5 w-5" /></Button>}
    >
      {recentExpenses.length === 0 && <p className="text-sm text-muted-foreground">Nenhum gasto registrado ainda. Use o atalho “Gasto” para lançar o primeiro.</p>}
      <ul className="divide-y divide-border">{recentExpenses.slice(0, 5).map(expense => <li key={expense.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="min-w-0"><p className="font-medium break-words">{expense.descricao}</p><p className="text-xs text-muted-foreground">{formatDateBR(expense.data)} · {EXPENSE_LABELS[expense.categoria] ?? expense.categoria}</p></div><span className="text-destructive font-semibold tabular-nums">{hidden ? PRIVATE_CURRENCY : `-${money(expense.valor)}`}</span></li>)}</ul>
    </CollapsibleSection>
    {account === 'career' && <CollapsibleSection
      title="Seus Cofrinhos"
      icon={PiggyBank}
      summary={`${piggyBanks.length} cofrinho(s) cadastrado(s)`}
      actions={<Button size="icon" variant="ghost" aria-label="Gerenciar cofrinhos" onClick={() => navigate('/financas')}><ArrowUpRight className="h-5 w-5" /></Button>}
    >
      {piggyBanks.length === 0 && <p className="text-sm text-muted-foreground">Nenhum cofrinho criado. Acesse Finanças para começar a guardar.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{piggyBanks.map(bank => <Card key={bank.id} className="dashboard-block p-0"><CardContent className="p-5 space-y-3"><div className="flex justify-between gap-3"><h3 className="font-semibold break-words min-w-0">{bank.nome}</h3><PiggyBank className="h-5 w-5 shrink-0 text-gold" /></div><p className="dashboard-financial-value font-semibold text-gold">{money(bank.valorAtual)}</p>{bank.objetivo && bank.objetivo > 0 && <><Progress value={hidden ? 0 : bank.valorAtual / bank.objetivo * 100} className="h-2" /><p className="text-xs text-muted-foreground">Objetivo: {money(bank.objetivo)}</p></>}</CardContent></Card>)}</div>
    </CollapsibleSection>}
  </>;
}