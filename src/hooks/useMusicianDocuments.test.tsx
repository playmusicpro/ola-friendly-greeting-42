import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { emptyLegalProfile, newDocumentDraft } from '@/lib/musicianDocuments';

const mocks = vi.hoisted(() => ({ user: { id: 'owner-1' } as { id: string } | null, from: vi.fn(), upsert: vi.fn(), insert: vi.fn(), eq: vi.fn(), single: vi.fn(), upload: vi.fn(), remove: vi.fn(), download: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from, storage: { from: () => ({ upload: mocks.upload, remove: mocks.remove, download: mocks.download }) } } }));
import { useLegalProfile, useMusicianDocuments } from './useMusicianDocuments';
const profile = { ...emptyLegalProfile(), full_name: 'Ana Silva', tax_id: '12345678900' };
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{children}</QueryClientProvider>;

beforeEach(() => {
  vi.clearAllMocks(); mocks.user = { id: 'owner-1' };
  const query = { select: vi.fn(() => query), eq: mocks.eq, maybeSingle: vi.fn(async () => ({ data: profile, error: null })), single: mocks.single, upsert: mocks.upsert, insert: mocks.insert, order: vi.fn(() => query), range: vi.fn(async () => ({ data: [], error: null })) };
  mocks.from.mockReturnValue(query); mocks.eq.mockReturnValue(query); mocks.upsert.mockReturnValue(query); mocks.single.mockResolvedValue({ data: profile, error: null }); mocks.insert.mockResolvedValue({ error: null }); mocks.upload.mockResolvedValue({ error: null }); mocks.remove.mockResolvedValue({ error: null }); mocks.download.mockResolvedValue({ data: new Blob(['pdf']), error: null });
});
describe('Dados jurídicos privados', () => {
  it('salva todos os dados do perfil no usuário atual e atualiza a leitura', async () => {
    const { result } = renderHook(() => useLegalProfile(), { wrapper }); await waitFor(() => expect(result.current.profile?.full_name).toBe('Ana Silva'));
    const value = { ...profile, full_name: 'Ana Souza', pix_key: 'ana@example.test' }; mocks.single.mockResolvedValue({ data: value, error: null });
    await act(async () => { await result.current.save.mutateAsync(value); }); expect(mocks.upsert).toHaveBeenCalledWith({ ...value, user_id: 'owner-1' }, { onConflict: 'user_id' }); expect(mocks.eq).toHaveBeenCalledWith('user_id', 'owner-1'); await waitFor(() => expect(result.current.profile?.pix_key).toBe('ana@example.test'));
  });
  it('não grava perfil ou documento sem autenticação', async () => {
    mocks.user = null; const legal = renderHook(() => useLegalProfile(), { wrapper }); const documents = renderHook(() => useMusicianDocuments(), { wrapper });
    await act(async () => { await expect(legal.result.current.save.mutateAsync(profile)).rejects.toThrow('Faça login novamente.'); await expect(documents.result.current.save.mutateAsync({ draft: newDocumentDraft(profile), pdf: new Blob() })).rejects.toThrow('Faça login novamente.'); }); expect(mocks.upsert).not.toHaveBeenCalled(); expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('salva snapshot e arquivo somente na pasta do dono sem alterar shows', async () => {
    const { result } = renderHook(() => useMusicianDocuments(), { wrapper }); const draft = newDocumentDraft(profile, { id: 'show-1', cache: 2000 });
    await act(async () => { await result.current.save.mutateAsync({ draft, pdf: new Blob(['PDF']) }); });
    expect(mocks.upload).toHaveBeenCalledWith(expect.stringMatching(/^owner-1\/[^/]+\/documento.pdf$/), expect.any(Blob), { contentType: 'application/pdf' }); expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'owner-1', show_id: 'show-1', payload: draft })); expect(mocks.from).not.toHaveBeenCalledWith('shows');
  });
  it('remove upload órfão e propaga erro quando salvar histórico falha', async () => {
    mocks.insert.mockResolvedValue({ error: new Error('Gravação recusada') }); const { result } = renderHook(() => useMusicianDocuments(), { wrapper });
    await act(async () => { await expect(result.current.save.mutateAsync({ draft: newDocumentDraft(profile), pdf: new Blob(['PDF']) })).rejects.toThrow('Gravação recusada'); }); expect(mocks.remove).toHaveBeenCalledWith([expect.stringMatching(/^owner-1\//)]);
  });
  it('recusa leitura de caminho de outro dono antes de acessar armazenamento', async () => {
    const { result } = renderHook(() => useMusicianDocuments(), { wrapper }); await expect(result.current.readPdf('other-owner/documento.pdf')).rejects.toThrow('Documento indisponível'); expect(mocks.download).not.toHaveBeenCalled();
  });
});