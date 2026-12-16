import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ remove: vi.fn(), status: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: mocks.success } }));
vi.mock('@/hooks/useFinancialData', () => ({ useFinancialData: () => ({
  shows: [], showMusicians: [], expenses: [], incomes: [], generalExpenses: [], piggyBanks: [], goalMovements: [],
  fixedExpenses: [{ id: 'rent', description: 'Aluguel', amount: 500, dueDay: 5, active: true }],
  deleteFixedExpense: mocks.remove, setFixedExpenseActive: mocks.status,
}) }));
vi.mock('@/components/ModuleArtwork', () => ({ default: () => null }));
vi.mock('@/components/StatCard', () => ({ default: () => null }));
vi.mock('@/components/FinancialGoals', () => ({ default: () => null }));
vi.mock('@/components/StatementImportCenter', () => ({ default: () => null }));
vi.mock('@/components/ShowForm', () => ({ ShowForm: () => null }));
vi.mock('@/hooks/useExpenseCategories', () => ({ useExpenseCategories: () => ({ categories: [] }) }));
vi.mock('@/components/ExpenseForm', () => ({ ExpenseForm: () => null }));
vi.mock('@/components/PiggyBankForm', () => ({ PiggyBankForm: () => null }));
vi.mock('@/components/PiggyBankTransactionForm', () => ({ PiggyBankTransactionForm: () => null }));
import Financas from './Financas';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.remove.mockResolvedValue(true);
  mocks.status.mockResolvedValue(true);
});

const setup = () => {
  const result = render(<MemoryRouter><Financas /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Despesas Fixas: abrir ou fechar detalhes' }));
  return result;
};

it('inicia recolhida e mantém a ação de adicionar acessível', () => {
  render(<MemoryRouter><Financas /></MemoryRouter>);
  expect(screen.queryByRole('switch', { name: 'Ativar ou desativar Aluguel' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Adicionar' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Despesas Fixas: abrir ou fechar detalhes' }));
  expect(screen.getByRole('switch', { name: 'Ativar ou desativar Aluguel' })).toBeVisible();
});

it('cancelar a confirmação não exclui a despesa', () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Excluir despesa fixa Aluguel' }));
  expect(mocks.remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(mocks.remove).not.toHaveBeenCalled();
});

it('confirmar exclui apenas o item escolhido e informa sucesso', async () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Excluir despesa fixa Aluguel' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar Exclusão' }));
  await waitFor(() => expect(mocks.remove).toHaveBeenCalledExactlyOnceWith('rent'));
  await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
});

it('não informa sucesso quando o banco recusa a exclusão', async () => {
  mocks.remove.mockResolvedValue(false);
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Excluir despesa fixa Aluguel' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar Exclusão' }));
  await waitFor(() => expect(mocks.remove).toHaveBeenCalledTimes(1));
  expect(mocks.success).not.toHaveBeenCalled();
});

it('o controle de ativação altera o status sem chamar a exclusão', async () => {
  setup();
  fireEvent.click(screen.getByRole('switch', { name: 'Ativar ou desativar Aluguel' }));
  await waitFor(() => expect(mocks.status).toHaveBeenCalledExactlyOnceWith('rent', false));
  expect(mocks.remove).not.toHaveBeenCalled();
});