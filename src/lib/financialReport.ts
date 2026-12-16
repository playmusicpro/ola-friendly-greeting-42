import { calculateMonthlyFinancials, showCashReceipts, toISODate } from '@/lib/calculations';
import { categoryDistribution, type CategorySlice } from '@/lib/dashboardFinancialCharts';
import type { CustomExpenseCategory } from '@/lib/expenseCategories';
import type { Show, Expense, FixedExpense, Income, GeneralExpense, PiggyBank, GoalMovement } from '@/types';
import { financialInputForAccount, isProLaboreIncome } from '@/lib/financialAccount';

export type ReportKind = 'month' | 'quarter' | 'semester' | 'year' | 'custom';
export type ReportPeriod = { start: Date; end: Date; label: string };
export type ReportInput = { shows: Show[]; expenses: Expense[]; fixedExpenses: FixedExpense[]; incomes: Income[]; generalExpenses: GeneralExpense[]; piggyBanks?: PiggyBank[]; goalMovements?: { date: string; valor: number; tipo: string }[] };

const monthName = (d: Date, style: 'long' | 'short' = 'long') => d.toLocaleDateString('pt-BR', { month: style }).replace('.', '');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const round = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
const pct = (part: number, total: number) => total > 0 ? round(part / total * 100) : 0;

/** Período em meses inteiros. "ym" = 'AAAA-MM'. Trimestre/semestre: índice 1..4 / 1..2. */
export function reportPeriod(kind: ReportKind, opts: { ym?: string; year?: number; index?: number; fromYm?: string; toYm?: string }): ReportPeriod {
  const parse = (ym: string) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1); };
  const year = opts.year ?? new Date().getFullYear();
  if (kind === 'month') { const d = parse(opts.ym!); return { start: d, end: d, label: `${cap(monthName(d))} de ${d.getFullYear()}` }; }
  if (kind === 'quarter') { const i = Math.min(4, Math.max(1, opts.index ?? 1)); return { start: new Date(year, (i - 1) * 3, 1), end: new Date(year, i * 3 - 1, 1), label: `${i}º trimestre de ${year}` }; }
  if (kind === 'semester') { const i = Math.min(2, Math.max(1, opts.index ?? 1)); return { start: new Date(year, (i - 1) * 6, 1), end: new Date(year, i * 6 - 1, 1), label: `${i}º semestre de ${year}` }; }
  if (kind === 'year') return { start: new Date(year, 0, 1), end: new Date(year, 11, 1), label: `Relatório anual de ${year}` };
  let a = parse(opts.fromYm!), b = parse(opts.toYm!);
  if (a > b) [a, b] = [b, a];
  const months = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (months > 11) b = new Date(a.getFullYear(), a.getMonth() + 11, 1);
  return { start: a, end: b, label: `${cap(monthName(a, 'short'))}/${a.getFullYear()} a ${cap(monthName(b, 'short'))}/${b.getFullYear()}` };
}

export function periodMonths(p: ReportPeriod): Date[] {
  const out: Date[] = [];
  for (let d = new Date(p.start); d <= p.end && out.length < 12; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push(d);
  return out;
}

export type MonthRow = { month: Date; label: string; receitas: number; despesas: number; lucro: number; margem: number; custosShows: number; fixas: number; avulsas: number; shows: number };

export function buildPersonalReportSummary(input: ReportInput, period: ReportPeriod, custom: CustomExpenseCategory[] = []) {
  const months = periodMonths(period);
  const start = toISODate(months[0]);
  const last = months[months.length - 1];
  const end = toISODate(new Date(last.getFullYear(), last.getMonth() + 1, 0));
  const personal = financialInputForAccount({
    shows: [], expenses: input.expenses, fixedExpenses: [], incomes: input.incomes,
    generalExpenses: input.generalExpenses, goalMovements: [], piggyBanks: [], customCategories: custom,
  }, 'personal');
  const incomes = personal.incomes.filter(income => income.date >= start && income.date <= end);
  const expenses = personal.generalExpenses.filter(expense => expense.data >= start && expense.data <= end);
  const totalIncome = round(incomes.reduce((sum, income) => sum + income.amount, 0));
  const proLabore = round(incomes.filter(isProLaboreIncome).reduce((sum, income) => sum + income.amount, 0));
  const totalExpenses = round(expenses.reduce((sum, expense) => sum + expense.valor, 0));
  const personalExpenses = personal.expenses.filter(expense => expense.date >= start && expense.date <= end);
  const distribution = categoryDistribution([], personalExpenses, [], expenses, start, end, 1, custom).filter(category => category.value > 0).sort((a, b) => b.value - a.value);
  const distTotal = distribution.reduce((sum, category) => sum + category.value, 0);
  return {
    totalIncome, proLabore, otherIncome: round(totalIncome - proLabore), totalExpenses,
    balance: round(totalIncome - totalExpenses), movementCount: incomes.length + expenses.length,
    distribution: distribution.map(category => ({ ...category, pct: pct(category.value, distTotal) })),
  };
}

export function buildFinancialReport(input: ReportInput, period: ReportPeriod, custom: CustomExpenseCategory[] = []) {
  const months = periodMonths(period);
  const start = toISODate(months[0]);
  const last = months[months.length - 1];
  const end = toISODate(new Date(last.getFullYear(), last.getMonth() + 1, 0));
  const career = financialInputForAccount({
    shows: input.shows, expenses: input.expenses, fixedExpenses: input.fixedExpenses, incomes: input.incomes,
    generalExpenses: input.generalExpenses, goalMovements: (input.goalMovements ?? []) as GoalMovement[], piggyBanks: input.piggyBanks ?? [], customCategories: custom,
  }, 'career');
  const reserves = { goalMovements: career.goalMovements, piggyBanks: career.piggyBanks };
  const rows: MonthRow[] = months.map(m => {
    const r = calculateMonthlyFinancials(career.shows, career.expenses, career.fixedExpenses, career.incomes, m, reserves);
    const ms = toISODate(m), me = toISODate(new Date(m.getFullYear(), m.getMonth() + 1, 0));
    const shows = career.shows.filter(s => s.realizado && s.date >= ms && s.date <= me).length;
    return { month: m, label: cap(monthName(m, 'short')), receitas: r.faturamentoBruto, despesas: r.totalGastos, lucro: r.lucroLiquidoReal, margem: r.dre.margemFinal, custosShows: r.custosShows, fixas: r.despesasFixas, avulsas: r.saidasAvulsas, shows };
  });
  const monthly = months.map(m => calculateMonthlyFinancials(career.shows, career.expenses, career.fixedExpenses, career.incomes, m, reserves));
  const sum = (k: keyof (typeof monthly)[number]) => round(monthly.reduce((t, r) => t + (r[k] as number), 0));
  const faturamento = sum('faturamentoBruto'), custosShows = sum('custosShows'), fixas = sum('despesasFixas'), avulsas = sum('saidasAvulsas');
  const margemContribuicao = sum('margemContribuicao'), lucro = sum('lucroLiquidoReal'), aportesMetas = sum('aportesMetas'), aportesCofrinhos = sum('aportesCofrinhos');
  const showsRealizados = rows.reduce((t, r) => t + r.shows, 0);
  const showReceipts = round(career.shows.flatMap(showCashReceipts).filter(r => r.date >= start && r.date <= end).reduce((t, r) => t + r.amount, 0));
  const kpis = {
    showsRealizados, faturamento, custosShows, despesasGeraisFixas: round(fixas + avulsas), fixas, avulsas,
    margemContribuicao, margemContribuicaoPct: pct(margemContribuicao, faturamento), lucro, margemLiquidaPct: pct(lucro, faturamento),
    ticketMedio: showsRealizados > 0 ? round(showReceipts / showsRealizados) : 0,
    taxaSobraPct: pct(lucro + aportesMetas, faturamento), taxaReservaPct: pct(aportesMetas + aportesCofrinhos, faturamento),
    totalGastos: round(custosShows + fixas + avulsas),
  };
  const distribution: CategorySlice[] = categoryDistribution(career.shows, career.expenses, career.fixedExpenses, career.generalExpenses, start, end, months.length, custom).filter(c => c.value > 0).sort((a, b) => b.value - a.value);
  const distTotal = distribution.reduce((t, c) => t + c.value, 0);
  const personal = buildPersonalReportSummary(input, period, custom);
  return { period, rows, kpis, distribution: distribution.map(c => ({ ...c, pct: pct(c.value, distTotal) })), insights: buildInsights(rows, kpis), personal };
}

export type FinancialReport = ReturnType<typeof buildFinancialReport>;
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function buildInsights(rows: MonthRow[], k: { faturamento: number; lucro: number; margemContribuicaoPct: number; margemLiquidaPct: number; fixas: number; totalGastos: number; custosShows: number; taxaReservaPct: number; showsRealizados: number; ticketMedio: number }) {
  const active = rows.filter(r => r.receitas > 0 || r.despesas > 0);
  const by = (f: (r: MonthRow) => number, pool = active) => pool.length ? [...pool].sort((a, b) => f(b) - f(a)) : [];
  const withRevenue = active.filter(r => r.receitas > 0);
  const ranking = active.length >= 2 ? {
    faturamento: { best: by(r => r.receitas)[0], worst: by(r => r.receitas).at(-1)! },
    lucro: { best: by(r => r.lucro)[0], worst: by(r => r.lucro).at(-1)! },
    margem: withRevenue.length >= 2 ? { best: by(r => r.margem, withRevenue)[0], worst: by(r => r.margem, withRevenue).at(-1)! } : null,
  } : null;
  const avgDesp = active.length ? active.reduce((t, r) => t + r.despesas, 0) / active.length : 0;
  const attention: string[] = [];
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    if (prev && prev.receitas > 0 && r.receitas <= prev.receitas * 0.7) attention.push(`${r.label}: receita caiu ${Math.round((1 - r.receitas / prev.receitas) * 100)}% em relação a ${prev.label}.`);
    if (active.length >= 2 && avgDesp > 0 && r.despesas >= avgDesp * 1.3) attention.push(`${r.label}: pico de despesas (${brl(r.despesas)}, ${Math.round((r.despesas / avgDesp - 1) * 100)}% acima da média).`);
    if (r.lucro < 0) attention.push(`${r.label}: mês fechou no prejuízo (${brl(r.lucro)}).`);
  });
  const fixedShare = pct(k.fixas, k.totalGastos);
  if (fixedShare >= 40) attention.push(`Custos fixos concentram ${fixedShare.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% de todas as despesas do período.`);
  let seasonality = 'Período curto demais para identificar sazonalidade; use 3 meses ou mais.';
  if (withRevenue.length >= 3) {
    const sorted = by(r => r.receitas, withRevenue);
    const ratio = sorted.at(-1)!.receitas > 0 ? sorted[0].receitas / sorted.at(-1)!.receitas : 0;
    seasonality = ratio >= 1.8
      ? `Receita sazonal: ${sorted[0].label} rendeu ${ratio.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}x mais que ${sorted.at(-1)!.label}. Planeje reservas nos meses fortes para cobrir os fracos.`
      : `Receita estável entre os meses (variação de até ${ratio.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}x), sem sazonalidade forte.`;
  }
  const base = active.slice(-3);
  const avg = (f: (r: MonthRow) => number) => base.length ? round(base.reduce((t, r) => t + f(r), 0) / base.length) : 0;
  const lastMonth = rows[rows.length - 1].month;
  const projection = base.length ? Array.from({ length: 3 }, (_, i) => {
    const m = new Date(lastMonth.getFullYear(), lastMonth.getMonth() + i + 1, 1);
    return { label: `${cap(monthName(m, 'short'))}/${m.getFullYear()}`, receitas: avg(r => r.receitas), despesas: avg(r => r.despesas), lucro: avg(r => r.lucro) };
  }) : [];
  const health = k.faturamento <= 0 ? 'sem receitas registradas'
    : k.margemLiquidaPct >= 30 ? 'saudável' : k.margemLiquidaPct >= 10 ? 'estável, com margem apertada' : k.margemLiquidaPct >= 0 ? 'em alerta' : 'deficitária';
  const summary = k.faturamento <= 0
    ? 'Não há receitas registradas no período. Registre shows realizados e entradas para gerar um diagnóstico completo.'
    : `Saúde financeira ${health}: faturamento de ${brl(k.faturamento)} e lucro líquido real de ${brl(k.lucro)} (${k.margemLiquidaPct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% de margem), com ${k.showsRealizados} show(s) realizado(s).`;
  const habits: string[] = [];
  if (k.faturamento > 0) {
    habits.push(`Margem de contribuição de ${k.margemContribuicaoPct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%: ${k.margemContribuicaoPct >= 60 ? 'boa eficiência nos custos diretos dos shows.' : 'custos diretos (músicos, logística) consomem boa parte do cachê; revise formação e deslocamento.'}`);
    habits.push(`Custos diretos de show representam ${pct(k.custosShows, k.faturamento).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do faturamento.`);
    habits.push(`Taxa de reserva de ${k.taxaReservaPct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%: ${k.taxaReservaPct >= 10 ? 'hábito de poupança consistente.' : 'abaixo de 10%; automatize um aporte fixo após cada show.'}`);
    if (k.showsRealizados > 0) habits.push(`Ticket médio de ${brl(k.ticketMedio)} por show; use-o como piso ao negociar novos contratos.`);
    if (fixedShare >= 40) habits.push('Despesas fixas pesadas: renegocie assinaturas e custos recorrentes antes de cortar investimentos na carreira.');
  }
  const projectionBaseMonths = base.length;
  return { ranking, attention: attention.slice(0, 6), seasonality, projection, projectionBaseMonths, summary, habits };
}
