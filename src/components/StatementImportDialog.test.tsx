import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StatementImportAnalysis } from '@/types/statementImport';

const mocks = vi.hoisted(() => ({ analyze: vi.fn(), confirm: vi.fn() }));
vi.mock('@/hooks/useStatementImports', () => ({ useStatementImports: () => ({
  ownAccountIdentifier: '',
  analyze: { mutateAsync: mocks.analyze, isPending: false },
  confirm: { mutateAsync: mocks.confirm, isPending: false },
}) }));
vi.mock('@/hooks/useExpenseCategories', () => ({ useExpenseCategories: () => ({ categories: [] }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
import StatementImportDialog from './StatementImportDialog';

const analysis: StatementImportAnalysis = {
  batch: { id: '00000000-0000-4000-8000-000000000001', fileName: 'extrato.csv', fileFormat: 'csv', context: 'career', periodStart: '2026-12-01', periodEnd: '2026-12-03', status: 'preview', totalRows: 3, selectedCount: 0, importedCount: 0, linkedCount: 0, duplicateCount: 1, matchedCount: 1, aiStatus: 'completed', createdAt: '', confirmedAt: null, undoneAt: null },
  warning: null, skippedRows: 0,
  items: [
    { id: '00000000-0000-4000-8000-000000000011', lineNumber: 1, date: '2026-12-01', description: 'PIX MINHA CONTA', originalDescription: 'PIX MINHA CONTA', amount: 500, direction: 'out', externalId: null, category: 'prolabore', context: 'career', ownTransfer: true, duplicate: false, match: null, selected: true, action: 'import' },
    { id: '00000000-0000-4000-8000-000000000012', lineNumber: 2, date: '2026-12-02', description: 'CACHÊ SHOW', originalDescription: 'CACHÊ SHOW', amount: 900, direction: 'in', externalId: 'FIT-2', category: 'cache', context: 'career', ownTransfer: false, duplicate: true, match: null, selected: false, action: 'import' },
    { id: '00000000-0000-4000-8000-000000000013', lineNumber: 3, date: '2026-12-03', description: 'POSTO', originalDescription: 'POSTO', amount: 100, direction: 'out', externalId: null, category: 'combustivel', context: 'career', ownTransfer: false, duplicate: false, match: { type: 'expense', id: 'manual-1', label: 'Despesa · Posto' }, selected: false, action: 'link' },
  ],
};

beforeEach(() => { vi.clearAllMocks(); mocks.analyze.mockResolvedValue(analysis); mocks.confirm.mockResolvedValue({ result: { imported: 1, linked: 1 } }); });

describe('revisão da importação', () => {
  it('mantém novos marcados, duplicatas e correspondências desmarcados e confirma o lote editado', async () => {
    const onOpenChange = vi.fn();
    render(<StatementImportDialog open onOpenChange={onOpenChange} defaultContext="career" />);
    const file = new File(['Data;Histórico;Valor'], 'extrato.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText('Arquivo do extrato'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Analisar extrato' }));
    await screen.findByText('Revisão editável');

    expect(screen.getByRole('checkbox', { name: 'Selecionar linha 1' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Selecionar linha 2' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Selecionar linha 3' })).not.toBeChecked();
    expect(screen.getByText('Conta própria · ponte vinculada')).toBeVisible();

    fireEvent.change(screen.getAllByLabelText('Descrição', { exact: true })[0], { target: { value: 'Pró-labore dezembro' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar linha 3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar 2 selecionada(s)' }));
    await waitFor(() => expect(mocks.confirm).toHaveBeenCalledOnce());
    const payload = mocks.confirm.mock.calls[0][0];
    expect(payload.batchId).toBe(analysis.batch.id);
    expect(payload.items[0].description).toBe('Pró-labore dezembro');
    expect(payload.items[1].selected).toBe(false);
    expect(payload.items[2]).toEqual(expect.objectContaining({ selected: true, action: 'link' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('mostra erro claro para formato incompatível sem chamar o servidor', () => {
    render(<StatementImportDialog open onOpenChange={vi.fn()} defaultContext="personal" />);
    fireEvent.change(screen.getByLabelText('Arquivo do extrato'), { target: { files: [new File(['x'], 'extrato.pdf')] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Formato incompatível');
    expect(mocks.analyze).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Pessoal (PF)' })).toHaveAttribute('aria-pressed', 'true');
  });
});
