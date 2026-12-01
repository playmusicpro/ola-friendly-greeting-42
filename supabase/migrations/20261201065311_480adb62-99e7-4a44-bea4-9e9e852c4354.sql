CREATE TABLE public.musician_legal_profiles (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 full_name text NOT NULL DEFAULT '', nationality text NOT NULL DEFAULT '', marital_status text NOT NULL DEFAULT '', profession text NOT NULL DEFAULT '', rg text NOT NULL DEFAULT '', rg_issuer text NOT NULL DEFAULT '', tax_id text NOT NULL DEFAULT '', street text NOT NULL DEFAULT '', number text NOT NULL DEFAULT '', complement text NOT NULL DEFAULT '', neighborhood text NOT NULL DEFAULT '', city text NOT NULL DEFAULT '', state text NOT NULL DEFAULT '', zip_code text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', pix_key text NOT NULL DEFAULT '', bank_details text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.musician_legal_profiles TO authenticated;
GRANT ALL ON public.musician_legal_profiles TO service_role;
ALTER TABLE public.musician_legal_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY legal_profile_owner ON public.musician_legal_profiles FOR ALL TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
CREATE TRIGGER legal_profile_updated BEFORE UPDATE ON public.musician_legal_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TABLE public.musician_documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 show_id uuid, model text NOT NULL, title text NOT NULL, payload jsonb NOT NULL, pdf_path text NOT NULL, attachment_path text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.musician_documents TO authenticated;
GRANT ALL ON public.musician_documents TO service_role;
ALTER TABLE public.musician_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY documents_owner ON public.musician_documents FOR ALL TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
CREATE INDEX musician_documents_owner_created ON public.musician_documents(user_id,created_at DESC);
CREATE TRIGGER musician_documents_updated BEFORE UPDATE ON public.musician_documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY musician_documents_storage_owner ON storage.objects FOR ALL TO authenticated USING (bucket_id='musician-documents' AND (storage.foldername(name))[1]=auth.uid()::text) WITH CHECK (bucket_id='musician-documents' AND (storage.foldername(name))[1]=auth.uid()::text);
