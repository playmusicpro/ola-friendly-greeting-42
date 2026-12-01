import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import DashboardOperations from './DashboardOperations';

vi.mock('@/hooks/useFinancialData', () => ({ useFinancialData: () => ({
  shows: [], expenses: [], fixedExpenses: [], incomes: [], events: [],
  goals: [{ id: 'goal-1', nome: 'Reserva anual', valorMeta: 1000, periodo: 'mensal', dataInicio: '2026-01-01', dataFim: '2026-12-31', criadoEm: '2026-01-01', saldoAjuste: 250 }],
  generalExpenses: [{ id: 'expense-1', descricao: 'Transporte', categoria: 'combustivel', valor: 123.45, data: '2026-10-24' }],
  piggyBanks: [{ id: 'bank-1', nome: 'Novo instrumento', valorAtual: 250, objetivo: 1000, historico: [] }],
}) }));
vi.mock('./FinancialGoals', () => ({ default: () => null }));

describe('Sigilo nas operações restauradas', () => {
  it('oculta os valores de gastos recentes e reservas ao ativar o sigilo', () => {
    const { rerender } = render(<MemoryRouter><DashboardOperations /></MemoryRouter>);
    expect(screen.queryByText('-R$ 123,45')).not.toBeInTheDocument();
    expect(screen.queryByText('Novo instrumento')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Gastos Recentes: abrir ou fechar detalhes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Seus Cofrinhos: abrir ou fechar detalhes' }));
    expect(screen.getByText('-R$ 123,45')).toBeInTheDocument();
    expect(screen.getByText('R$ 250,00')).toBeInTheDocument();
    rerender(<MemoryRouter><DashboardOperations hidden /></MemoryRouter>);
    expect(screen.queryByText('-R$ 123,45')).not.toBeInTheDocument();
    expect(screen.queryByText('R$ 250,00')).not.toBeInTheDocument();
    expect(screen.getAllByText('R$ ****,**')).toHaveLength(2);
  });

  it('abre e fecha os cofrinhos pelo cabeçalho sem bloquear o gerenciamento', () => {
    render(<MemoryRouter><DashboardOperations /></MemoryRouter>);
    const trigger = screen.getByRole('button', { name: 'Seus Cofrinhos: abrir ou fechar detalhes' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Novo instrumento')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerenciar cofrinhos' })).toBeVisible();
    fireEvent.click(trigger);
    expect(screen.getByText('Novo instrumento')).toBeVisible();
    fireEvent.click(trigger);
    expect(screen.queryByText('Novo instrumento')).not.toBeInTheDocument();
  });

  it('mantém a Meta Atual recolhida e revela seu progresso sob clique', () => {
    render(<MemoryRouter><DashboardOperations goalOnly /></MemoryRouter>);
    const trigger = screen.getByRole('button', { name: 'Meta Atual: abrir ou fechar detalhes' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Faltam R$ 750,00')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerenciar meta' })).toBeVisible();
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Faltam R$ 750,00')).toBeVisible();
  });

  it('coloca o slot de finanças entre Próximos Eventos e Gastos Recentes', () => {
    render(<MemoryRouter><DashboardOperations afterEvents={<p>Finanças do mês</p>} /></MemoryRouter>);
    const events = screen.getByRole('heading', { name: 'Próximos Eventos' });
    const finances = screen.getByText('Finanças do mês');
    const gastos = screen.getByRole('button', { name: 'Gastos Recentes: abrir ou fechar detalhes' });
    expect(events.compareDocumentPosition(finances) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(finances.compareDocumentPosition(gastos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('mostra o ícone dourado no cabeçalho de Gastos Recentes', () => {
    render(<MemoryRouter><DashboardOperations /></MemoryRouter>);
    const trigger = screen.getByRole('button', { name: 'Gastos Recentes: abrir ou fechar detalhes' });
    expect(trigger.querySelector('.collapsible-block-icon')).not.toBeNull();
  });
});