import { describe, expect, it } from 'vitest';
import { buildFinancialReport, reportPeriod, periodMonths } from '@/lib/financialReport';
import { autoCategoryColor, customCategoryPalette, validateCategoryName } from '@/lib/expenseCategories';
import { categoryDistribution } from '@/lib/dashboardFinancialCharts';
import type { Show } from '@/types';
import { generateFinancialReportPdf } from '@/lib/financialReportPdf';
import { PDFDocument } from 'pdf-lib';

const show = (date: string, cache: number, pagamentoMusicos = 0): Show => ({ id: date, date, time: '20:00', local: 'Bar', tipo: 'Show', cache, numMusicos: 1, consumacao: 0, kmRodados: 0, combustivel: 0, pedagio: 0, roupas: 0, equipamentos: 0, outrosCustos: 0, pagamentoMusicos, realizado: true, cashTracking: false } as unknown as Show);

describe('Relatório financeiro', () => {
  it('períodos: trimestre, semestre, ano e intervalo limitado a 12 meses', () => {
    expect(periodMonths(reportPeriod('quarter', { year: 2026, index: 2 })).map(d => d.getMonth())).toEqual([3, 4, 5]);
    expect(periodMonths(reportPeriod('semester', { year: 2026, index: 2 }))).toHaveLength(6);
    expect(periodMonths(reportPeriod('year', { year: 2026 }))).toHaveLength(12);
    expect(periodMonths(reportPeriod('custom', { fromYm: '2025-01', toYm: '2026-12' }))).toHaveLength(12);
  });
  it('indicadores: shows, faturamento, ticket médio, margem e melhor/pior mês', () => {
    const data = { shows: [show('2026-01-10', 1000, 200), show('2026-01-20', 1000, 200), show('2026-02-05', 500, 100)], expenses: [], fixedExpenses: [], incomes: [], generalExpenses: [] };
    const r = buildFinancialReport(data, reportPeriod('custom', { fromYm: '2026-01', toYm: '2026-02' }));
    expect(r.kpis.showsRealizados).toBe(3);
    expect(r.kpis.faturamento).toBe(2500);
    expect(r.kpis.custosShows).toBe(500);
    expect(r.kpis.margemContribuicaoPct).toBe(80);
    expect(r.kpis.ticketMedio).toBeCloseTo(833.33, 2);
    expect(r.insights.ranking?.faturamento.best.label).toMatch(/jan/i);
    expect(r.insights.ranking?.faturamento.worst.label).toMatch(/fev/i);
    expect(r.insights.attention.some(a => /caiu/.test(a))).toBe(true);
  });
  it('separa PF da Carreira e resume a ponte de Pró-labore sem duplicá-la', () => {
    const data = {
      shows: [show('2026-01-10', 1000)], fixedExpenses: [],
      expenses: [{ id: 'pf-expense', category: 'equipamentos', description: 'Mercado', amount: 250, date: '2026-01-12', financialContext: 'personal' } as never],
      generalExpenses: [{ id: 'pf-expense', descricao: 'Mercado', categoria: 'Mercado', valor: 250, data: '2026-01-12', criadoEm: '', financialContext: 'personal' } as never],
      incomes: [
        { id: 'bridge', description: 'Pró-labore', amount: 400, date: '2026-01-11', source: 'other', financialContext: 'personal', internalTransfer: true },
        { id: 'other', description: 'Reembolso', amount: 50, date: '2026-01-12', source: 'other', financialContext: 'personal' },
      ] as never,
    };
    const r = buildFinancialReport(data, reportPeriod('month', { ym: '2026-01' }), [{ id: 'market', name: 'Mercado', color: '#3B82F6' }]);
    expect(r.kpis.faturamento).toBe(1000);
    expect(r.kpis.totalGastos).toBe(0);
    expect(r.personal).toMatchObject({ totalIncome: 450, proLabore: 400, otherIncome: 50, totalExpenses: 250, balance: 200, movementCount: 3 });
    expect(r.personal.distribution[0]).toMatchObject({ name: 'Mercado', value: 250, pct: 100, color: '#3B82F6' });
  });
  it('gera Carreira nas duas primeiras páginas e PF na terceira', async () => {
    const report = buildFinancialReport({ shows: [], expenses: [], fixedExpenses: [], incomes: [], generalExpenses: [] }, reportPeriod('month', { ym: '2026-01' }));
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(generateFinancialReportPdf(report, 'Ana'));
    });
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(3);
  });
});

describe('Categorias personalizadas', () => {
  it('cor automática pega a primeira livre da paleta', () => {
    expect(autoCategoryColor([])).toBe(customCategoryPalette[0]);
    expect(autoCategoryColor([customCategoryPalette[0]])).toBe(customCategoryPalette[1]);
  });
  it('rejeita nomes repetidos ou de categorias padrão', () => {
    expect(validateCategoryName('Combustível', [])).toBeTruthy();
    expect(validateCategoryName('divulgacao', [{ id: '1', name: 'Divulgação', color: '#3B82F6' }])).toBeTruthy();
    expect(validateCategoryName('Divulgação', [])).toBeNull();
  });
  it('gasto em categoria personalizada vira fatia própria com a cor salva', () => {
    const dist = categoryDistribution([], [{ id: 'e1', category: 'Divulgação', description: 'x', amount: 80, date: '2026-03-02' } as never], [], [{ id: 'e1', categoria: 'Divulgação', descricao: 'x', valor: 80, data: '2026-03-02', criadoEm: '' }], '2026-03-01', '2026-03-31', 1, [{ id: 'c', name: 'Divulgação', color: '#3B82F6' }]);
    expect(dist.find(d => d.name === 'Divulgação')).toEqual({ name: 'Divulgação', value: 80, color: '#3B82F6' });
    expect(dist.find(d => d.name === 'Outros')?.value).toBe(0);
  });
});
