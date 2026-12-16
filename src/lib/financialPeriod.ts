import type { Expense, FixedExpense, GeneralExpense, GoalMovement, Income, PiggyBank, Show } from '@/types';
import { showCashCosts, showCashReceipts, showOutstanding, toISODate } from '@/lib/calculations';
import { expenseCategories, expenseCategoryColor, type CategorySlice } from '@/lib/dashboardFinancialCharts';
import { normalizeCategoryName, type CustomExpenseCategory } from '@/lib/expenseCategories';

export type FinancePeriod = 'month' | 'quarter' | 'all';
export const financePeriodLabels: Record<FinancePeriod, string> = { month: 'Este Mês', quarter: 'Últimos 3 Meses', all: 'Todo o Período' };
export type FinancialPeriodInput = {
  shows: Show[]; expenses: Expense[]; generalExpenses: GeneralExpense[]; fixedExpenses: FixedExpense[];
  incomes: Income[]; goalMovements: GoalMovement[]; piggyBanks: PiggyBank[];
  customCategories?: CustomExpenseCategory[];
  /** Visões PF exibem a entrada da ponte; o consolidado a exclui para não duplicar a saída de Pró-labore. */
  includeInternalTransfers?: boolean;
};
const cents = (value: number) => Math.round((value + Number.EPSILON) * 100);
const sum = (values: number[]) => values.reduce((total, value) => total + cents(value), 0) / 100;
const reserveCategory = (name: string) => /^(reserva de emergencia|reserva|reservas)$/.test(normalizeCategoryName(name));

/** Cash dates filter realized movements; event dates filter outstanding balances and operational counts. */
export function calculateFinancialPeriod(input: FinancialPeriodInput, period: FinancePeriod, reference = new Date()) {
  const { shows, expenses, generalExpenses, fixedExpenses, incomes, goalMovements, piggyBanks, customCategories = [] } = input;
  const receipts = shows.flatMap(showCashReceipts);
  // Include entered operational costs even before performance; team cash stays confirmation-managed.
  const costs = shows.flatMap(show => showCashCosts({ ...show, realizado: true }));
  const bankHistory = piggyBanks.flatMap(bank => bank.historico);
  const dates = [toISODate(reference), ...shows.map(s => s.date), ...receipts.map(r => r.date), ...costs.map(r => r.date),
    ...expenses.map(e => e.date), ...incomes.map(i => i.date), ...goalMovements.map(m => m.date), ...bankHistory.map(h => h.data),
    ...fixedExpenses.flatMap(f => f.createdAt ? [f.createdAt.slice(0, 10)] : [])].filter(Boolean).sort();
  const first = dates[0] ?? toISODate(reference);
  const last = dates[dates.length - 1] ?? toISODate(reference);
  const start = period === 'all' ? `${first.slice(0, 7)}-01` : toISODate(new Date(reference.getFullYear(), reference.getMonth() - (period === 'quarter' ? 2 : 0), 1));
  const [lastYear, lastMonth] = last.split('-').map(Number);
  const end = period === 'all' ? toISODate(new Date(lastYear, lastMonth, 0)) : toISODate(new Date(reference.getFullYear(), reference.getMonth() + 1, 0));
  const inRange = (date: string) => date >= start && date <= end;
  const selectedShows = shows.filter(show => inRange(show.date));
  // generalExpenses is a second view of expenses, not another set of outflows.
  const generalById = new Map(generalExpenses.map(e => [e.id, e]));
  const teamAggregated = new Set(shows.filter(s => !s.cashTracking || s.deductTeam).map(s => s.id));
  const expenseRows = expenses.filter(e => e.origin !== 'team_payment' && !(e.origin?.startsWith('musician:') && e.showId && teamAggregated.has(e.showId))).map(e => ({ date: e.date, amount: e.amount, category: generalById.get(e.id)?.categoria ?? e.category, direct: !!e.origin?.startsWith('musician:') }));
  const fixedRows: { date: string; amount: number; category: string; direct: boolean }[] = [];
  const months: Date[] = [];
  const [year, month] = start.split('-').map(Number);
  for (let cursor = new Date(year, month - 1, 1); toISODate(cursor) <= end; cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)) {
    months.push(cursor);
    // Recurring commitments are not projected indefinitely into future event months.
    if (cursor > new Date(reference.getFullYear(), reference.getMonth(), 1)) continue;
    for (const fixed of fixedExpenses.filter(f => f.active !== false)) {
      if (fixed.createdAt && fixed.createdAt.slice(0, 7) > toISODate(cursor).slice(0, 7)) continue;
      const day = Math.min(fixed.dueDay, new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate());
      fixedRows.push({ date: toISODate(new Date(cursor.getFullYear(), cursor.getMonth(), day)), amount: fixed.amount, category: 'Despesas fixas', direct: false });
    }
  }
  const outflows = [...costs.map(row => ({ ...row, direct: true })), ...expenseRows, ...fixedRows].filter(row => inRange(row.date));
  const inflows = [...receipts, ...incomes.filter(i => input.includeInternalTransfers || !i.internalTransfer).map(i => ({ date: i.date, amount: i.amount }))].filter(row => inRange(row.date));
  const faturamentoBruto = sum(inflows.map(r => r.amount));
  const totalGastos = sum(outflows.map(r => r.amount));
  const projecaoCaixa = sum(selectedShows.map(showOutstanding));
  const lucroLiquidoReal = sum([faturamentoBruto, -totalGastos]);
  const aportesMetas = sum(goalMovements.filter(m => inRange(m.date)).map(m => m.tipo === 'deposito' ? m.valor : -m.valor));
  const aportesCofrinhos = sum(bankHistory.filter(h => inRange(h.data)).map(h => h.tipo === 'deposito' ? h.valor : -h.valor));
  const categoryReserves = sum(expenseRows.filter(e => inRange(e.date) && reserveCategory(e.category)).map(e => e.amount));
  const reservas = sum([categoryReserves, aportesMetas, aportesCofrinhos]);
  // Categorized reserve expenses already left the cash; subtract only actual transfers again.
  const saldoDisponivel = sum([lucroLiquidoReal, -aportesMetas, -aportesCofrinhos]);
  const margemFinal = faturamentoBruto === 0 ? 0 : lucroLiquidoReal / faturamentoBruto * 100;
  const custosShows = sum(outflows.filter(r => r.direct).map(r => r.amount));
  const despesasFixas = sum(fixedRows.filter(r => inRange(r.date)).map(r => r.amount));
  const saidasAvulsas = sum(expenseRows.filter(r => !r.direct && inRange(r.date)).map(r => r.amount));
  const distribution: CategorySlice[] = [];
  const categoryStyle = (name: string) => {
    const key = normalizeCategoryName(name);
    const custom = customCategories.find(c => normalizeCategoryName(c.name) === key);
    if (custom) return { name: custom.name, color: custom.color };
    if (reserveCategory(name)) return { name: 'Reserva de emergência', color: expenseCategoryColor(4) };
    if (name === 'Despesas fixas') return { name, color: expenseCategoryColor(4) };
    const index = /music|equipe/.test(key) ? 0 : /combust|transporte/.test(key) ? 1 : /alimenta|consuma/.test(key) ? 2 : /equipamento/.test(key) ? 3 : 4;
    return { name: expenseCategories[index], color: expenseCategoryColor(index) };
  };
  for (const row of outflows) {
    const style = categoryStyle(row.category);
    const slice = distribution.find(s => s.name === style.name);
    if (slice) slice.value = sum([slice.value, row.amount]);
    else distribution.push({ ...style, value: cents(row.amount) / 100 });
  }
  const point = (label: string, from: string, to: string) => ({ label, receitas: sum(inflows.filter(r => r.date >= from && r.date <= to).map(r => r.amount)), despesas: sum(outflows.filter(r => r.date >= from && r.date <= to).map(r => r.amount)) });
  const trend = period === 'month'
    ? Array.from({ length: new Date(reference.getFullYear(), reference.getMonth() + 1, 0).getDate() }, (_, index) => {
      const day = toISODate(new Date(reference.getFullYear(), reference.getMonth(), index + 1));
      return point(String(index + 1).padStart(2, '0'), day, day);
    })
    : months.map(m => point(m.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }), toISODate(m), toISODate(new Date(m.getFullYear(), m.getMonth() + 1, 0))));
  return { start, end, selectedShows, faturamentoBruto, totalGastos, projecaoCaixa, faturamentoProjetado: sum([faturamentoBruto, projecaoCaixa]),
    lucroLiquidoReal, saldoDisponivel, reservas, aportesMetas, aportesCofrinhos, custosShows, despesasFixas, saidasAvulsas,
    margemContribuicao: sum([faturamentoBruto, -custosShows]),
    dre: { receitaBruta: faturamentoBruto, custosDirectos: custosShows, despesasFixas: sum([despesasFixas, saidasAvulsas]), resultadoOperacional: lucroLiquidoReal, margemFinal },
    operational: { realizados: selectedShows.filter(s => s.realizado).length, sinal: selectedShows.filter(s => s.depositReceived && !s.settled && showOutstanding(s) > 0).length,
      pendentes: selectedShows.filter(s => !s.realizado && !s.depositReceived && showOutstanding(s) > 0).length,
      ticket: selectedShows.length ? sum(selectedShows.map(s => s.cache)) / selectedShows.length : 0 },
    charts: { trend, distribution, totalGastos },
  };
}