import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import DashboardFinancialCharts from '@/components/DashboardFinancialCharts';
import { useExpenseCategories } from '@/hooks/useExpenseCategories';
import DashboardTrend from '@/components/DashboardTrend';
import PlayDiagnosisCards from '@/components/PlayDiagnosisCards';
import { useFinancialData } from '@/hooks/useFinancialData';
import { useRepertoire } from '@/hooks/useRepertoire';
import { calculateMonthlyFinancials, calculateProjectedRevenue, formatCurrency, formatPercentage, generateAlerts } from '@/lib/calculations';
import { PRIVATE_CURRENCY } from '@/lib/dashboardFinancialCharts';

export default function Panorama() {
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(false);
  const { shows, expenses, fixedExpenses, incomes, generalExpenses, piggyBanks, goalMovements, project, events } = useFinancialData();
  const { categories: customCategories } = useExpenseCategories();
  const { songs, setlists } = useRepertoire();
  const monthly = calculateMonthlyFinancials(shows, expenses, fixedExpenses, incomes, new Date(), { goalMovements, piggyBanks });
  const projection = calculateProjectedRevenue(shows);
  const money = (value: number) => hidden ? PRIVATE_CURRENCY : formatCurrency(value);
  const alerts = generateAlerts(shows, monthly.dre);
  const trends = Array.from({ length: 6 }, (_, index) => {
    const now = new Date();
    const reference = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return { projection: calculateProjectedRevenue(shows, reference).faturamentoProjetado, result: calculateMonthlyFinancials(shows, expenses, fixedExpenses, incomes, reference, { goalMovements, piggyBanks }).dre.resultadoOperacional };
  });
  const metrics = [
    ['Lucro Líquido Real', money(monthly.lucroLiquidoReal)],
    ['Faturamento Bruto', money(monthly.faturamentoBruto)],
    ['Saldo Disponível no Caixa', money(monthly.saldoDisponivel)],
    ['Projeção de Caixa Futura', money(monthly.projecaoCaixa)],
    ['Faturamento Projetado', money(projection.faturamentoProjetado)],
    ['Custos Totais', money(monthly.totalGastos)],
    ['Reservas', money(piggyBanks.reduce((sum, bank) => sum + bank.valorAtual, 0))],
  ];
  return <div className="panorama-page mx-auto max-w-5xl space-y-6">
    <header className="flex items-center gap-3"><Button variant="ghost" size="icon" aria-label="Voltar ao Painel" onClick={() => navigate('/')}><ArrowLeft className="h-5 w-5" /></Button><div className="min-w-0"><h1 className="text-2xl font-semibold">Panorama Visual</h1><p className="text-sm text-muted-foreground">Analytics</p></div><Button className="ml-auto shrink-0 text-gold" variant="outline" size="icon" onClick={() => setHidden(value => !value)} aria-pressed={hidden} aria-label={hidden ? 'Mostrar valores' : 'Ocultar valores'} title={hidden ? 'Mostrar valores' : 'Ocultar valores'}>{hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</Button></header>

    <dl aria-label="Resumo principal" className="grid grid-cols-2 gap-4 border-y border-border py-5 sm:grid-cols-4">{[['Shows realizados', shows.filter(s => s.realizado).length], ['Margem do mês', hidden ? '•••' : formatPercentage(monthly.dre.margemFinal)], ['Músicas', songs.length], ['Setlists', setlists.length]].map(([name, value]) => <div key={name}><dt className="text-xs text-muted-foreground">{name}</dt><dd className="mt-2 text-xl font-semibold">{value}</dd></div>)}</dl>

    <DashboardFinancialCharts shows={shows} expenses={expenses} fixedExpenses={fixedExpenses} incomes={incomes} generalExpenses={generalExpenses} hidden={hidden} customCategories={customCategories} />
    {!hidden && <section aria-label="Tendências de seis meses" className="grid grid-cols-1 gap-3 sm:grid-cols-2"><div className="dashboard-block min-w-0 p-4"><h2 className="text-xs text-muted-foreground">Projeção · 6 meses</h2><DashboardTrend values={trends.map(point => point.projection)} label="Tendência do faturamento projetado em seis meses" tone="gold" /></div><div className="dashboard-block min-w-0 p-4"><h2 className="text-xs text-muted-foreground">Resultado · 6 meses</h2><DashboardTrend values={trends.map(point => point.result)} label="Tendência dos resultados em seis meses" tone="blue" /></div></section>}

    <PlayDiagnosisCards monthly={monthly} hidden={hidden} />
    {!hidden && alerts.map(alert => <p key={alert.id} className="border-l-2 border-gold pl-3 text-sm text-gold">{alert.message}</p>)}
    <section className="dashboard-block space-y-3 p-4"><h2 className="text-base font-semibold">Agenda e Projeto</h2><p className="text-sm text-muted-foreground">{events.filter(event => !event.realizado).length} eventos pendentes</p>{project.id && <div><h3 className="font-medium">{project.name}</h3><p className="text-sm text-muted-foreground">{money(project.savedValue)} / {money(project.totalValue)}</p></div>}</section>
    <div className="flex flex-wrap gap-3"><Button onClick={() => navigate('/financas')}>Finanças</Button><Button variant="outline" onClick={() => navigate('/analises')}>Análise por Evento</Button><Button variant="outline" onClick={() => navigate('/agenda')}>Agenda</Button></div>

    <section aria-labelledby="panorama-financial-summary" className="space-y-4">
      <h2 id="panorama-financial-summary" className="text-center text-sm font-medium text-muted-foreground">Resumo financeiro</h2>
      <div className="panorama-metrics">
        {metrics.map(([title, value]) => <article className="panorama-metric-card dashboard-block min-w-0 p-4 sm:p-5" key={title}><h3 className="text-xs font-medium leading-relaxed text-muted-foreground sm:text-sm">{title}</h3><p className="mt-3 break-words text-lg font-medium tabular-nums text-gold sm:text-xl">{value}</p></article>)}
      </div>
    </section>
  </div>;
}