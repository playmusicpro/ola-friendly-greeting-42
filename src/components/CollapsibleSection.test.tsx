import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CollapsibleSection from './CollapsibleSection';

describe('Bloco recolhível', () => {
  it('começa fechado, mantém a ação acessível e abre e fecha pelo cabeçalho', () => {
    render(
      <CollapsibleSection
        title="Gastos Gerais"
        summary="2 gastos"
        actions={<button type="button">Adicionar Gasto</button>}
      >
        <p>Detalhe interno</p>
      </CollapsibleSection>,
    );

    const trigger = screen.getByRole('button', { name: 'Gastos Gerais: abrir ou fechar detalhes' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Detalhe interno')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Adicionar Gasto' })).toBeVisible();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Detalhe interno')).toBeVisible();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Detalhe interno')).not.toBeInTheDocument();
  });
});
