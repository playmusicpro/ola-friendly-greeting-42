import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import SubscriptionGate from './SubscriptionGate';

const { useSubscription } = vi.hoisted(() => ({ useSubscription: vi.fn() }));
vi.mock('@/hooks/useSubscription', () => ({ useSubscription }));

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

function renderGate(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LocationProbe />
      <Routes>
        {['/', '/planos'].map((route) => (
          <Route key={route} path={route} element={
            <SubscriptionGate lockedLayout={<p>Escolha um plano para renovar</p>}>
              <p>Ferramentas liberadas</p>
            </SubscriptionGate>
          } />
        ))}
      </Routes>
    </MemoryRouter>,
  );
}

describe('bloqueio por validade', () => {
  it('redireciona o plano mensal vencido para Planos com o aviso de expiração', async () => {
    useSubscription.mockReturnValue({
      isActive: false,
      isLoading: false,
      profile: { status: 'active', plan_type: 'monthly', plan_expires_at: '2026-12-01T12:00:00Z' },
    });
    renderGate();
    expect(await screen.findByText('Escolha um plano para renovar')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/planos?expirado=1');
    expect(screen.queryByText('Ferramentas liberadas')).not.toBeInTheDocument();
  });

  it('mantém o vitalício liberado sem redirecionar', () => {
    useSubscription.mockReturnValue({ isActive: true, isLoading: false, profile: { plan_type: 'lifetime_founder' } });
    renderGate();
    expect(screen.getByText('Ferramentas liberadas')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });
});
