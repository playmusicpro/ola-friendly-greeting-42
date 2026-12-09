import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { calculateMonthlyFinancials } from '@/lib/calculations';

const mocks = vi.hoisted(() => ({ from: vi.fn(), toast: vi.fn(), user: { id: 'owner-1' } as { id: string } | null, fail: false }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }));
vi.mock('@/hooks/use-toast', () => ({ toast: mocks.toast }));
import { useFinancialData } from './useFinancialData';

describe('Despesas fixas: exclusão e status independentes', () => {
  let fixed: Record<string, unknown>[];
  let history: Record<string, unknown>[];
  let writes: { table: string; operation: string; filters: Record<string, unknown>; values?: Record<string, unknown> }[];

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { id: 'owner-1' };
    mocks.fail = false;
    fixed = [{ id: 'rent', user_id: 'owner-1', descricao: 'Aluguel', valor: 500, dia_vencimento: 5, ativo: true }];
    history = [{ id: 'receipt', user_id: 'owner-1', descricao: 'Aluguel pago', valor: 100, categoria: 'outros', data: '2026-11-20' }];
    writes = [];
    mocks.from.mockImplementation((table: string) => {
      let operation = 'read';
      let values: Record<string, unknown> | undefined;
      const filters: Record<string, unknown> = {};
      let single = false;
      const query = {
        select: () => query,
        eq: (field: string, value: unknown) => { filters[field] = value; return query; },
        order: () => query, gte: () => query, is: () => query, limit: () => query, range: () => query,
        maybeSingle: () => { single = true; return query; },
        single: () => { single = true; return query; },
        delete: () => { operation = 'delete'; return query; },
        update: (payload: Record<string, unknown>) => { operation = 'update'; values = payload; return query; },
        then: (resolve: (value: unknown) => unknown) => {
          if (operation !== 'read') {
            writes.push({ table, operation, filters: { ...filters }, values });
            if (mocks.fail) return Promise.resolve({ data: null, error: { message: 'Exclusão recusada' } }).then(resolve);
            const match = (row: Record<string, unknown>) => Object.entries(filters).every(([key, value]) => row[key] === value);
            const row = fixed.find(match);
            if (!row) return Promise.resolve({ data: null, error: { message: 'Registro não encontrado' } }).then(resolve);
            if (operation === 'delete') fixed = fixed.filter(item => !match(item));
            else Object.assign(row, values);
            return Promise.resolve({ data: { id: row.id }, error: null }).then(resolve);
          }
          const rows = table === 'fixed_expenses' ? fixed : table === 'expenses' ? history : [];
          return Promise.resolve({ data: single ? null : rows.map(row => ({ ...row })), error: null }).then(resolve);
        },
      };
      return query;
    });
  });

  const setup = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(() => useFinancialData(), { wrapper });
  };

  it('exclui somente a despesa do proprietário e atualiza a lista e os totais sem apagar históricos', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.fixedExpenses).toHaveLength(1));
    await waitFor(() => expect(result.current.expenses).toHaveLength(1));
    const totals = () => calculateMonthlyFinancials([], result.current.expenses, result.current.fixedExpenses, [], new Date(2026, 10, 30));
    expect(totals().totalGastos).toBe(600);
    await act(async () => { expect(await result.current.deleteFixedExpense('rent')).toBe(true); });
    await waitFor(() => expect(result.current.fixedExpenses).toEqual([]));
    expect(totals().despesasFixas).toBe(0);
    expect(totals().totalGastos).toBe(100);
    expect(history).toHaveLength(1);
    expect(writes).toEqual([{ table: 'fixed_expenses', operation: 'delete', filters: { id: 'rent', user_id: 'owner-1' }, values: undefined }]);
  });

  it('desativa e reativa alterando somente ativo, sem excluir o registro', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.fixedExpenses).toHaveLength(1));
    await act(async () => { expect(await result.current.setFixedExpenseActive('rent', false)).toBe(true); });
    await waitFor(() => expect(result.current.fixedExpenses[0]).toMatchObject({ id: 'rent', active: false, amount: 500 }));
    expect(calculateMonthlyFinancials([], [], result.current.fixedExpenses).despesasFixas).toBe(0);
    await act(async () => { expect(await result.current.setFixedExpenseActive('rent', true)).toBe(true); });
    await waitFor(() => expect(result.current.fixedExpenses[0]?.active).toBe(true));
    expect(calculateMonthlyFinancials([], [], result.current.fixedExpenses).despesasFixas).toBe(500);
    expect(writes.map(write => [write.operation, write.values])).toEqual([['update', { ativo: false }], ['update', { ativo: true }]]);
    expect(fixed).toHaveLength(1);
  });

  it('mantém a lista e os totais quando a exclusão falha e mostra o erro real', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.fixedExpenses).toHaveLength(1));
    mocks.fail = true;
    await act(async () => { expect(await result.current.deleteFixedExpense('rent')).toBe(false); });
    expect(result.current.fixedExpenses).toHaveLength(1);
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ description: 'Exclusão recusada', variant: 'destructive' }));
  });

  it('não envia exclusão sem sessão autenticada', async () => {
    mocks.user = null;
    const { result } = setup();
    await act(async () => { expect(await result.current.deleteFixedExpense('rent')).toBe(false); });
    expect(writes).toEqual([]);
  });
});