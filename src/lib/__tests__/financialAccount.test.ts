import { describe, expect, it } from 'vitest';
import { calculateFinancialPeriod } from '@/lib/financialPeriod';
import { financialInputForAccount } from '@/lib/financialAccount';
import type { Show } from '@/types';

const show = { id: 'show', date: '2026-12-10', time: '20:00', local: 'Bar', tipo: 'Show', cache: 1000, numMusicos: 1, consumacao: 0, kmRodados: 0, combustivel: 0, pedagio: 0, roupas: 0, equipamentos: 0, outrosCustos: 0, pagamentoMusicos: 0, realizado: true, cashTracking: true, settled: true, settlementDate: '2026-12-10' } as Show;
const input = {
  shows: [show],
  expenses: [
    { id: 'career-cost', category: 'equipamentos' as const, description: 'Cabo', amount: 100, date: '2026-12-10', financialContext: 'career' as const },
    { id: 'personal-cost', category: 'equipamentos' as const, description: 'Mercado', amount: 250, date: '2026-12-11', financialContext: 'personal' as const },
  ],
  generalExpenses: [
    { id: 'career-cost', descricao: 'Cabo', categoria: 'equipamentos', valor: 100, data: '2026-12-10', criadoEm: '', financialContext: 'career' as const },
    { id: 'personal-cost', descricao: 'Mercado', categoria: 'Mercado', valor: 250, data: '2026-12-11', criadoEm: '', financialContext: 'personal' as const },
  ],
  fixedExpenses: [], goalMovements: [], piggyBanks: [],
  customCategories: [{ id: 'market', name: 'Mercado', color: '#3B82F6' }],
  incomes: [
    { id: 'pf-bridge', description: 'Pró-labore', amount: 400, date: '2026-12-11', source: 'other' as const, financialContext: 'personal' as const, internalTransfer: true },
    { id: 'pf-other', description: 'Reembolso', amount: 50, date: '2026-12-12', source: 'other' as const, financialContext: 'personal' as const },
  ],
};

describe('Seletor global Carreira e Pessoal', () => {
  it('mantém despesas PF fora do lucro e da margem dos shows', () => {
    const career = calculateFinancialPeriod(financialInputForAccount(input, 'career'), 'month', new Date(2026, 11, 15));
    expect(career.faturamentoBruto).toBe(1000);
    expect(career.totalGastos).toBe(100);
    expect(career.lucroLiquidoReal).toBe(900);
    expect(career.dre.margemFinal).toBe(90);
  });

  it('PF recebe a ponte de Pró-labore uma vez e separa suas próprias despesas', () => {
    const personalInput = financialInputForAccount(input, 'personal');
    const personal = calculateFinancialPeriod(personalInput, 'month', new Date(2026, 11, 15));
    expect(personalInput.shows).toHaveLength(0);
    expect(personal.faturamentoBruto).toBe(450);
    expect(personal.totalGastos).toBe(250);
    expect(personal.lucroLiquidoReal).toBe(200);
    expect(personal.charts.distribution.find(category => category.name === 'Mercado')?.value).toBe(250);
  });
});
