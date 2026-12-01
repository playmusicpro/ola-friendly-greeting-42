import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyLegalProfile } from '@/lib/musicianDocuments';
import { showFormDefaults } from '@/lib/showForm';

const mocks = vi.hoisted(() => ({ save: vi.fn(), generate: vi.fn(), download: vi.fn(), success: vi.fn(), error: vi.fn() }));
const legal = { ...emptyLegalProfile(), full_name: 'Ana Silva', tax_id: '12345678900', city: 'Recife', state: 'PE', pix_key: 'ana@example.test' };
vi.mock('@/hooks/useMusicianDocuments', () => ({ useLegalProfile: () => ({ profile: legal, isLoading: false }), useMusicianDocuments: () => ({ save: { mutateAsync: mocks.save } }) }));
vi.mock('@/hooks/useProfile', () => ({ useProfile: () => ({ profile: { name: 'Ana', email: 'ana@example.test' }, isLoading: false }) }));
vi.mock('@/hooks/useFinancialData', () => ({ useFinancialData: () => ({ shows: [] }) }));
vi.mock('@/lib/musicianDocumentPdf', () => ({ generateMusicianPdf: mocks.generate, downloadDocument: mocks.download, shareDocument: vi.fn(), validateAttachment: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error, info: vi.fn() } }));
import MusicianDocumentEditor from './MusicianDocumentEditor';
import ShowDocumentAction from './ShowDocumentAction';
const show = { ...showFormDefaults({ title: 'Noite de MPB', contractor: 'Bar Central', date: '2026-12-10', time: '20:00', endTime: '23:00', local: 'Bar Central', cache: 2000, depositAmount: 500, depositReceived: true }), id: 'show-1' };
beforeEach(() => { vi.clearAllMocks(); mocks.generate.mockResolvedValue(new Blob(['pdf'], { type: 'application/pdf' })); mocks.save.mockResolvedValue(undefined); });
describe('Comprovantes integrados ao show', () => {
  it('abre a ação do show e salva PDF com dados reais do show e do contratado', async () => {
    render(<MemoryRouter><ShowDocumentAction show={show} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Gerar Comprovante' }));
    await waitFor(() => expect(screen.getByLabelText('Nome do responsável')).toHaveValue('Bar Central'));
    fireEvent.change(screen.getByLabelText('Nome do responsável'), { target: { value: 'José da Produção' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar no Histórico' }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ draft: expect.objectContaining({ showId: 'show-1', model: 'receipt', contractor: expect.objectContaining({ full_name: 'Ana Silva', pix_key: 'ana@example.test' }), client: expect.objectContaining({ full_name: 'José da Produção' }), fee: 2000, deposit: 500, depositReceived: true }), pdf: expect.any(Blob), attachment: null }));
    expect(show.contractor).toBe('Bar Central'); expect(show.cache).toBe(2000); expect(mocks.success).toHaveBeenCalled();
  });
  it('não anuncia sucesso se o salvamento do histórico é recusado', async () => {
    mocks.save.mockRejectedValue(new Error('Permissão recusada')); render(<MemoryRouter><MusicianDocumentEditor initialShow={show} receiptOnly /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar no Histórico' }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Permissão recusada')); expect(mocks.success).not.toHaveBeenCalled();
  });
  it('cria contrato com dados preenchidos do show e perfil, preservando o caixa original', async () => {
    render(<MemoryRouter><ShowDocumentAction show={show} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Gerar / Criar Contrato' }));
    await waitFor(() => expect(screen.getByLabelText('CPF / CNPJ')).toHaveValue(''));
    fireEvent.change(screen.getByLabelText('CPF / CNPJ'), { target: { value: '987.654.321-00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar no Histórico' }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ draft: expect.objectContaining({ model: 'social', showId: 'show-1', event: 'Noite de MPB', date: '2026-12-10', start: '20:00', end: '23:00', fee: 2000, deposit: 500, depositReceived: true, contractor: expect.objectContaining({ full_name: 'Ana Silva', pix_key: 'ana@example.test' }), client: expect.objectContaining({ full_name: 'Bar Central', tax_id: '987.654.321-00' }) }), pdf: expect.any(Blob), attachment: null }));
    expect(show.cache).toBe(2000);
    expect(show.depositReceived).toBe(true);
  });
  it('dados colados são editáveis e aparecem no PDF gerado', async () => {
    render(<MemoryRouter><MusicianDocumentEditor initialShow={show} /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Colar dados do cliente'), { target: { value: 'Nome: Maria Costa\nCPF: 123.456.789-00\nTelefone: 81999999999' } }); fireEvent.click(screen.getByRole('button', { name: 'Preencher dados' }));
    fireEvent.click(screen.getByRole('button', { name: 'Baixar PDF' }));
    await waitFor(() => expect(mocks.generate).toHaveBeenCalledWith(expect.objectContaining({ client: expect.objectContaining({ full_name: 'Maria Costa', tax_id: '123.456.789-00', phone: '81999999999' }) }), null)); expect(mocks.download).toHaveBeenCalled();
  });
});