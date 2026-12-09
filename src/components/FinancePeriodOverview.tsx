import { CalendarDays, CheckCircle2, Clock3, Coins, PiggyBank, TrendingDown, TrendingUp, Wallet, Percent } from 'lucide-react';
import { Button } from '@/components/ui/button';
import DashboardFinancialCharts from '@/components/DashboardFinancialCharts';
import { formatCurrency, formatPercentage } from '@/lib/calculations';
import { financePeriodLabels, type FinancePeriod, type FinancialPeriodInput, type calculateFinancialPeriod } from '@/lib/financialPeriod';
import { PRIVATE_CURRENCY } from '@/lib/dashboardFinancialCharts';
import { formatDateBR } from '@/lib/dateUtils';

type Props = { input: FinancialPeriodInput; totals: ReturnType<typeof calculateFinancialPeriod>; period: FinancePeriod; onPeriodChange: (period: FinancePeriod) => void; hidden?: boolean };
export default function FinancePeriodOverview({ input, totals, period, onPeriodChange, hidden = false }: Props) {
  const money = (value: number) => hidden ? PRIVATE_CURRENCY : formatCurrency(value);
  const label = financePeriodLabels[period];
  const metrics = [
    { title: 'Faturamento Bruto', value: money(totals.faturamentoBruto), icon: TrendingUp, tone: 'text-success' },
    { title: 'Projeção de Caixa Futura', value: money(totals.projecaoCaixa), icon: Clock3, tone: 'text-primary' },
    { title: 'Faturamento Projetado', value: money(totals.faturamentoProjetado), icon: TrendingUp, tone: 'text-primary' },
    { title: 'Custos Totais', value: money(totals.totalGastos), icon: TrendingDown, tone: 'text-destructive' },
    { title: 'Lucro Líquido Real', value: money(totals.lucroLiquidoReal), icon: Coins, tone: totals.lucroLiquidoReal >= 0 ? 'text-success' : 'text-destructive' },
    { title: 'Margem Líquida', value: hidden ? '•••' : formatPercentage(totals.dre.margemFinal), icon: Percent, tone: 'text-gold' },
    { title: 'Reservas', value: money(totals.reservas), icon: PiggyBank, tone: 'text-gold' },
    { title: 'Saldo Disponível no Caixa', value: money(totals.saldoDisponivel), icon: Wallet, tone: 'text-gold' },
  ];
  return <div className="finance-period-overview space-y-7">
    <section className="finance-period-control space-y-3" aria-label="Período financeiro">
      <div className="flex items-center gap-2 text-sm font-medium text-gold"><CalendarDays className="h-4 w-4" />Período financeiro</div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Selecionar período financeiro">
        {(['month', 'quarter', 'all'] as const).map(value => <Button key={value} variant="ghost" className="finance-period-button h-auto min-h-12 whitespace-normal px-2 py-2 text-xs sm:text-sm" aria-pressed={period === value} onClick={() => onPeriodChange(value)}>{financePeriodLabels[value]}</Button>)}
      </div>
      <p className="text-sm" aria-live="polite">Exibindo dados de: <strong className="text-gold">{label}</strong></p>
      <p className="text-xs text-muted-foreground">{formatDateBR(totals.start)} a {formatDateBR(totals.end)}</p>
    </section>
    <section aria-label="Resumo financeiro" className="space-y-4">
      <div><h2 className="text-lg font-semibold">Resumo Financeiro</h2><p className="text-xs text-muted-foreground">{label}</p></div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(({ title, value, icon: Icon, tone }) => <div key={title} className="finance-period-metric min-w-0 p-4"><Icon className={`mb-3 h-4 w-4 ${tone}`} /><dt className="min-h-10 text-xs leading-5 text-muted-foreground">{title}</dt><dd className={`mt-2 break-words text-lg font-semibold tabular-nums sm:text-xl ${tone}`}>{value}</dd></div>)}
      </dl>
    </section>
    <section aria-label="Indicadores operacionais" className="space-y-4">
      <div><h2 className="text-lg font-semibold">Indicadores Operacionais</h2><p className="text-xs text-muted-foreground">{label}</p></div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { name: 'Shows Realizados', value: totals.operational.realizados, icon: CheckCircle2 },
          { name: 'Shows com Sinal Pago', value: totals.operational.sinal, icon: Coins },
          { name: 'Shows Agendados Pendentes', value: totals.operational.pendentes, icon: CalendarDays },
          { name: 'Ticket Médio por Show', value: money(totals.operational.ticket), icon: TrendingUp },
        ].map(({ name, value, icon: Icon }) => <div key={name} className="finance-period-metric min-w-0 p-4"><Icon className="mb-2 h-4 w-4 text-gold" /><dt className="min-h-10 text-xs leading-5 text-muted-foreground">{name}</dt><dd className="mt-2 break-words text-lg font-semibold tabular-nums">{value}</dd></div>)}
      </dl>
    </section>
    <DashboardFinancialCharts {...input} hidden={hidden} dataOverride={totals.charts} periodLabel={label} />
  </div>;
}