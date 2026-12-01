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
    const { data, error } = await supabase.from('musician_documents').select('id,title,model,pdf_path,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).range(pageParam, pageParam + 19);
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
  return { history, save, readPdf };
}