import { describe, it, expect } from 'vitest';
import { calculateProLabore, isProLaboreCategory } from '@/lib/expenseCategories';

describe('pró-labore automático', () => {
  it('soma só despesas da categoria Pró-labore dentro do período', () => {
    const rows = [
      { categoria: 'prolabore', valor: 1000, data: '2026-12-05' },
      { categoria: 'Pró-labore', valor: 500, data: '2026-12-20' },
      { categoria: 'combustivel', valor: 300, data: '2026-12-06' },
      { categoria: 'prolabore', valor: 700, data: '2026-11-30' },
    ];
    expect(calculateProLabore(rows, '2026-12-01', '2026-12-31')).toEqual({ total: 1500, count: 2 });
  });
  it('reconhece variações do nome', () => {
    expect(isProLaboreCategory('Pro labore')).toBe(true);
    expect(isProLaboreCategory('Outros')).toBe(false);
  });
});
