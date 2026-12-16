import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinancialAccountProvider } from '@/contexts/FinancialAccountContext';
import FinancialAccountSwitcher from '@/components/FinancialAccountSwitcher';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));

describe('Seletor global de conta', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('salva Pessoal (PF) como conta ativa', () => {
    render(<FinancialAccountProvider><FinancialAccountSwitcher /></FinancialAccountProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Pessoal (PF)' }));
    expect(window.localStorage.setItem).toHaveBeenCalledWith('playpro-financial-account:user-1', 'personal');
    expect(screen.getByRole('button', { name: 'Pessoal (PF)' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('restaura a conta escolhida ao abrir o app', () => {
    vi.mocked(window.localStorage.getItem).mockReturnValue('personal');
    render(<FinancialAccountProvider><FinancialAccountSwitcher /></FinancialAccountProvider>);
    expect(screen.getByRole('button', { name: 'Pessoal (PF)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Minha Carreira / PJ' })).toHaveAttribute('aria-pressed', 'false');
  });
});
