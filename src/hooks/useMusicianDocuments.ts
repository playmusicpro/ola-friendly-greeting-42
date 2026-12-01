import { useMutation, useQuery, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { emptyLegalProfile, legalProfileSchema, type LegalProfile, type DocumentDraft, documentModels } from '@/lib/musicianDocuments';
import type { Json } from '@/integrations/supabase/types';

export function useLegalProfile() {
  const { user } = useAuth(); const cache = useQueryClient();
  const query = useQuery({ queryKey: ['legal-profile', user?.id], enabled: !!user?.id, queryFn: async () => {
    if (!user?.id) throw new Error('Faça login novamente.');
    const { data, error } = await supabase.from('musician_legal_profiles').select('*').eq('user_id', user.id).maybeSingle();
    if (error) throw error; return data ? { ...emptyLegalProfile(), ...legalProfileSchema.parse(data) } : emptyLegalProfile();
  } });
  const save = useMutation({ mutationFn: async (values: LegalProfile) => {
    if (!user?.id) throw new Error('Faça login novamente.');
    const parsed = legalProfileSchema.parse(values);
    const { data, error } = await supabase.from('musician_legal_profiles').upsert({ ...parsed, user_id: user.id }, { onConflict: 'user_id' }).select('*').single();
    if (error) throw error; return { ...emptyLegalProfile(), ...legalProfileSchema.parse(data) };
  }, onSuccess: data => cache.setQueryData(['legal-profile', user?.id], data) });
  return { profile: query.data, isLoading: query.isLoading, error: query.error, save };
}

export function useMusicianDocuments() {
  const { user } = useAuth(); const cache = useQueryClient();
  const history = useInfiniteQuery({ queryKey: ['musician-documents', user?.id], enabled: !!user?.id, initialPageParam: 0, queryFn: async ({ pageParam }) => {
    if (!user?.id) throw new Error('Faça login novamente.');
    const { data, error } = await supabase.from('musician_documents').select('id,title,model,pdf_path,created_at,payload,signed_path,signed_name,signed_at').eq('user_id', user.id).order('created_at', { ascending: false }).range(pageParam, pageParam + 19);
    if (error) throw error; return data;
  }, getNextPageParam: (last, pages) => last.length === 20 ? pages.length * 20 : undefined });
  const save = useMutation({ mutationFn: async ({ draft, pdf, attachment }: { draft: DocumentDraft; pdf: Blob; attachment?: File | null }) => {
    if (!user?.id) throw new Error('Faça login novamente.');
    const root = `${user.id}/${crypto.randomUUID()}`; const pdfPath = `${root}/documento.pdf`; let attachmentPath: string | null = null;
    const storage = supabase.storage.from('musician-documents'); const uploaded: string[] = [];
    try {
      const pdfResult = await storage.upload(pdfPath, pdf, { contentType: 'application/pdf' }); if (pdfResult.error) throw pdfResult.error; uploaded.push(pdfPath);
      if (attachment) { attachmentPath = `${root}/pix.${attachment.type === 'application/pdf' ? 'pdf' : attachment.type === 'image/png' ? 'png' : 'jpg'}`; const result = await storage.upload(attachmentPath, attachment); if (result.error) throw result.error; uploaded.push(attachmentPath); }
      const { error } = await supabase.from('musician_documents').insert({ user_id: user.id, show_id: draft.showId || null, model: draft.model, title: `${documentModels[draft.model]} — ${draft.event || draft.venue}`, payload: draft as unknown as Json, pdf_path: pdfPath, attachment_path: attachmentPath });
      if (error) throw error;
    } catch (error) { if (uploaded.length) await storage.remove(uploaded); throw error; }
  }, onSuccess: () => cache.invalidateQueries({ queryKey: ['musician-documents', user?.id] }) });
  const readPdf = async (path: string) => { if (!user?.id || !path.startsWith(`${user.id}/`)) throw new Error('Documento indisponível.'); const { data, error } = await supabase.storage.from('musician-documents').download(path); if (error) throw error; return data; };
  const refresh = () => cache.invalidateQueries({ queryKey: ['musician-documents', user?.id] });
  const uploadSigned = useMutation({ mutationFn: async ({ id, file, previous }: { id: string; file: File; previous?: string | null }) => {
    if (!user?.id) throw new Error('Faça login novamente.');
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) throw new Error('Envie um PDF, JPG ou PNG.');
    if (file.size > 15 * 1024 * 1024) throw new Error('O arquivo deve ter até 15 MB.');
    const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
    const path = `${user.id}/${id}/assinado-${Date.now()}.${ext}`; const storage = supabase.storage.from('musician-documents');
    const up = await storage.upload(path, file, { contentType: file.type }); if (up.error) throw up.error;
    const { error } = await supabase.from('musician_documents').update({ signed_path: path, signed_name: file.name.slice(0, 200), signed_at: new Date().toISOString() }).eq('id', id).eq('user_id', user.id);
    if (error) { await storage.remove([path]); throw error; }
    if (previous?.startsWith(`${user.id}/`)) await storage.remove([previous]);
  }, onSuccess: refresh });
  const removeSigned = useMutation({ mutationFn: async ({ id, path }: { id: string; path: string }) => {
    if (!user?.id) throw new Error('Faça login novamente.');
    const { error } = await supabase.from('musician_documents').update({ signed_path: null, signed_name: null, signed_at: null }).eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    if (path.startsWith(`${user.id}/`)) await supabase.storage.from('musician-documents').remove([path]);
  }, onSuccess: refresh });
  return { history, save, readPdf, uploadSigned, removeSigned };
}