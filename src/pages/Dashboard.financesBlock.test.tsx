import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@/hooks/useProfile', () => ({ useProfile: () => ({ profile: { name: 'Ana Silva' } }) }));
vi.mock('@/hooks/useFinancialData', () => ({
  useFinancialData: () => ({
    nextShow: null,
    shows: [],
    expenses: [],
    fixedExpenses: [],
    incomes: [],
    piggyBanks: [],
    goalMovements: [],
    addShow: vi.fn(),
    updateShow: vi.fn(),
    duplicateShow: vi.fn(),
    addGeneralExpense: vi.fn(),
  }),
}));
vi.mock('@/hooks/useShowNotifications', () => ({ useShowNotifications: () => {} }));
vi.mock('@/hooks/useOnboarding', () => ({ useOnboarding: () => ({ showOnboarding: false, setShowOnboarding: vi.fn(), completeOnboarding: vi.fn() }) }));
vi.mock('@/hooks/useExpenseCategories', () => ({ useExpenseCategories: () => ({ categories: [] }) }));
vi.mock('@/components/ProfileAvatar', () => ({ default: () => null }));
vi.mock('@/components/Onboarding', () => ({ default: () => null }));
vi.mock('@/components/FounderVipDialog', () => ({ default: () => null }));
vi.mock('@/components/FinancialReportDialog', () => ({ default: () => null }));
vi.mock('@/components/ShowForm', () => ({ ShowForm: () => null }));
vi.mock('@/components/ExpenseForm', () => ({ ExpenseForm: () => null }));
vi.mock('@/components/DashboardOperations', () => ({
  default: ({ afterEvents }: { afterEvents?: ReactNode }) => <>{afterEvents}</>,
}));

import Dashboard from './Dashboard';

describe('Bloco Finanças do mês no painel', () => {
  it('abre recolhido e traz o ícone dourado no cabeçalho', () => {
    render(<Dashboard />);
    const trigger = screen.getByRole('button', { name: 'Finanças do mês: abrir ou fechar detalhes' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.querySelector('.collapsible-block-icon')).not.toBeNull();
    expect(screen.getByText(/Saldo disponível/)).toBeInTheDocument();
  });
});
