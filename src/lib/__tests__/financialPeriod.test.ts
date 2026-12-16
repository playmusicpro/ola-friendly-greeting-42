import { describe, expect, it } from 'vitest';
import { calculateFinancialPeriod } from '../financialPeriod';
import type { Show } from '@/types';

const ref = new Date(2026, 11, 9);
const base: Show = { id: 'a', date: '2026-12-20', time: '20:00', local: 'Bar', tipo: 'Bar', cache: 1000, numMusicos: 1, consumacao: 0, kmRodados: 0, combustivel: 0, pedagio: 0, roupas: 0, equipamentos: 0, outrosCustos: 0, pagamentoMusicos: 0, cashTracking: true, depositAmount: 500 };
const run = (shows: Show[], extra = {}) => calculateFinancialPeriod({ shows, expenses: [], generalExpenses: [], fixedExpenses: [], incomes: [], goalMovements: [], piggyBanks: [], ...extra }, 'month', ref);

describe('Regras de recebimento por show', () => {
  it('quitação: 100% realizado e nada projetado', () => {
    const r = run([{ ...base, depositReceived: true, depositDate: '2026-12-01', settled: true, settlementDate: '2026-12-05' }]);
    expect([r.faturamentoBruto, r.projecaoCaixa]).toEqual([1000, 0]);
  });
  it('apenas sinal: sinal realizado e restante projetado', () => {
    const r = run([{ ...base, depositReceived: true, depositDate: '2026-12-01' }]);
    expect([r.faturamentoBruto, r.projecaoCaixa, r.faturamentoProjetado]).toEqual([500, 500, 1000]);
  });
  it('sem sinal e sem quitação: tudo projetado', () => {
    const r = run([base]);
    expect([r.faturamentoBruto, r.projecaoCaixa]).toEqual([0, 1000]);
  });
  it('margem é zero sem faturamento e lucro = bruto - custos', () => {
    const r = run([], { expenses: [{ id: 'e', category: 'equipamentos', description: 'X', amount: 100, date: '2026-12-02' }] });
    expect([r.lucroLiquidoReal, r.dre.margemFinal]).toEqual([-100, 0]);
  });
  it('não soma a entrada PF da ponte de Pró-labore no consolidado', () => {
    const incomes = [{ id: 'pf', description: 'Pró-labore', amount: 500, date: '2026-12-05', source: 'other' as const, financialContext: 'personal' as const, internalTransfer: true }];
    const consolidated = run([], { incomes,
      expenses: [{ id: 'career', category: 'equipamentos', description: 'Pró-labore', amount: 500, date: '2026-12-05', financialContext: 'career', internalTransfer: true }],
      generalExpenses: [{ id: 'career', descricao: 'Pró-labore', categoria: 'prolabore', valor: 500, data: '2026-12-05', criadoEm: '', financialContext: 'career', internalTransfer: true }] });
    expect([consolidated.faturamentoBruto, consolidated.totalGastos, consolidated.lucroLiquidoReal]).toEqual([0, 500, -500]);
    const pf = calculateFinancialPeriod({ shows: [], expenses: [], generalExpenses: [], fixedExpenses: [], goalMovements: [], piggyBanks: [], includeInternalTransfers: true, incomes }, 'month', ref);
    expect(pf.faturamentoBruto).toBe(500);
  });
  it('reserva de emergência entra em Reservas e o donut bate com Custos Totais', () => {
    const r = run([], { expenses: [{ id: 'e', category: 'equipamentos', description: 'R', amount: 200, date: '2026-12-02' }], generalExpenses: [{ id: 'e', categoria: 'RESERVA DE EMERGÊNCIA', descricao: 'R', valor: 200, data: '2026-12-02', criadoEm: '' }] });
    expect(r.reservas).toBe(200);
    expect(r.charts.distribution.reduce((s, i) => s + i.value, 0)).toBe(r.totalGastos);
  });
});
