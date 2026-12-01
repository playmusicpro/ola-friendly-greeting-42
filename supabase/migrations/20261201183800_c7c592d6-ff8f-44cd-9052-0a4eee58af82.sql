REVOKE ALL ON public.expense_categories FROM anon;
COMMENT ON TABLE public.expense_categories IS E'@graphql({"omit": true})';