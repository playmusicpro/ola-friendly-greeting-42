ALTER TABLE public.musician_documents ADD COLUMN IF NOT EXISTS signed_path text, ADD COLUMN IF NOT EXISTS signed_name text, ADD COLUMN IF NOT EXISTS signed_at timestamptz;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.musician_documents TO authenticated;
GRANT ALL ON public.musician_documents TO service_role;