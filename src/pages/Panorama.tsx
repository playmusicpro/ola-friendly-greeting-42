import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import FinancePeriodOverview from '@/components/FinancePeriodOverview';
import { useFinancePeriod } from '@/hooks/useFinancePeriod';
import { calculateFinancialPeriod, financePeriodLabels } from '@/lib/financialPeriod';
import { useExpenseCategories } from '@/hooks/useExpenseCategories';
import DashboardTrend from '@/components/DashboardTrend';
import PlayDiagnosisCards from '@/components/PlayDiagnosisCards';
import { useFinancialData } from '@/hooks/useFinancialData';
import { useRepertoire } from '@/hooks/useRepertoire';
import { formatCurrency, generateAlerts } from '@/lib/calculations';
import { PRIVATE_CURRENCY } from '@/lib/dashboardFinancialCharts';
import { useFinancialAccount } from '@/contexts/FinancialAccountContext';
import { financialInputForAccount } from '@/lib/financialAccount';

export default function Panorama() {
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(false);
  const { shows, expenses, fixedExpenses, incomes, generalExpenses, piggyBanks, goalMovements, project, events, financialErrors = [], isFinancialLoading } = useFinancialData();
  const { categories: customCategories } = useExpenseCategories();
  const { songs, setlists } = useRepertoire();
  const { period, setPeriod } = useFinancePeriod();
  const { account } = useFinancialAccount();
  const financialInput = financialInputForAccount({ shows, expenses, fixedExpenses, incomes, generalExpenses, piggyBanks, goalMovements, customCategories }, account);
  const monthly = calculateFinancialPeriod(financialInput, period);
  const money = (value: number) => hidden ? PRIVATE_CURRENCY : formatCurrency(value);
  const alerts = account === 'career' ? generateAlerts(monthly.selectedShows, monthly.dre) : [];
  const trends = monthly.charts.trend;
  return <div className="panorama-page mx-auto max-w-5xl space-y-6">
    <header className="flex items-center gap-3"><Button variant="ghost" size="icon" aria-label="Voltar ao Painel" onClick={() => navigate('/')}><ArrowLeft className="h-5 w-5" /></Button><div className="min-w-0"><h1 className="text-2xl font-semibold">Panorama Visual</h1><p className="text-sm text-muted-foreground">{account === 'career' ? 'Analytics da Carreira' : 'Resumo e categorias da conta Pessoal (PF)'}</p></div><Button className="ml-auto shrink-0 text-gold" variant="outline" size="icon" onClick={() => setHidden(value => !value)} aria-pressed={hidden} aria-label={hidden ? 'Mostrar valores' : 'Ocultar valores'} title={hidden ? 'Mostrar valores' : 'Ocultar valores'}>{hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</Button></header>

    {financialErrors.length > 0 && <p role="alert" className="text-sm text-destructive">Alguns dados não carregaram ({financialErrors.join(', ')}). O restante já está atualizado.</p>}
    {isFinancialLoading ? <p role="status" className="text-muted-foreground">Carregando dados financeiros…</p> : <>
    <FinancePeriodOverview input={financialInput} totals={monthly} period={period} onPeriodChange={setPeriod} hidden={hidden} account={account} />
    {!hidden && <section aria-label="Tendências do período" className="grid grid-cols-1 gap-3 sm:grid-cols-2"><div className="dashboard-block min-w-0 p-4"><h2 className="text-xs text-muted-foreground">Receitas · {financePeriodLabels[period]}</h2><DashboardTrend values={trends.map(point => point.receitas)} label="Tendência das receitas realizadas no período" tone="gold" /></div><div className="dashboard-block min-w-0 p-4"><h2 className="text-xs text-muted-foreground">Resultado · {financePeriodLabels[period]}</h2><DashboardTrend values={trends.map(point => point.receitas - point.despesas)} label="Tendência dos resultados no período" tone="blue" /></div></section>}

    {account === 'career' && <PlayDiagnosisCards monthly={monthly} hidden={hidden} periodLabel={financePeriodLabels[period]} />}
    {!hidden && alerts.map(alert => <p key={alert.id} className="border-l-2 border-gold pl-3 text-sm text-gold">{alert.message}</p>)}
    </>}
    <section className="dashboard-block space-y-3 p-4"><h2 className="text-base font-semibold">Agenda, Repertório e Projeto</h2><p className="text-sm text-muted-foreground">{events.filter(event => !event.realizado && event.date >= monthly.start && event.date <= monthly.end).length} eventos pendentes · {financePeriodLabels[period]}</p><p className="text-sm text-muted-foreground">{songs.length} músicas · {setlists.length} setlists no repertório</p>{project.id && <div><h3 className="font-medium">{project.name} · saldo atual</h3><p className="text-sm text-muted-foreground">{money(project.savedValue)} / {money(project.totalValue)}</p></div>}</section>
    <div className="flex flex-wrap gap-3"><Button onClick={() => navigate('/financas')}>Finanças</Button>{account === 'career' && <Button variant="outline" onClick={() => navigate('/analises')}>Análise por Evento</Button>}<Button variant="outline" onClick={() => navigate('/agenda')}>Agenda</Button></div>

  </div>;
}