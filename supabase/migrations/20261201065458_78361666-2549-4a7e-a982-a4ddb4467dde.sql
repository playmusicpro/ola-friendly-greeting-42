REVOKE ALL ON public.musician_legal_profiles FROM anon;
REVOKE ALL ON public.musician_documents FROM anon;
COMMENT ON TABLE public.musician_legal_profiles IS E'@graphql({"omit": true})';
COMMENT ON TABLE public.musician_documents IS E'@graphql({"omit": true})';