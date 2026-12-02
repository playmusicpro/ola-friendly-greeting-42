import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import SubscriptionRenewalBanner from './SubscriptionRenewalBanner';

const { useSubscription } = vi.hoisted(() => ({ useSubscription: vi.fn() }));
vi.mock('@/hooks/useSubscription', () => ({ useSubscription }));

describe('aviso visual de renovação', () => {
  it('mostra os dias restantes e leva para Planos', () => {
    useSubscription.mockReturnValue({ renewalReminder: { planType: 'monthly', expiresAt: '2026-12-07T12:00:00Z', daysRemaining: 5 } });
    render(<MemoryRouter><SubscriptionRenewalBanner /></MemoryRouter>);
    expect(screen.getByRole('status', { name: 'Aviso de renovação do plano' })).toHaveTextContent('Seu Plano Mensal vence em 5 dias.');
    expect(screen.getByRole('link', { name: 'Renovar agora' })).toHaveAttribute('href', '/planos');
  });

  it('não ocupa espaço quando não há aviso', () => {
    useSubscription.mockReturnValue({ renewalReminder: null });
    const { container } = render(<MemoryRouter><SubscriptionRenewalBanner /></MemoryRouter>);
    expect(container).toBeEmptyDOMElement();
  });
});
