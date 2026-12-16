REVOKE ALL ON public.statement_import_batches FROM anon, authenticated;
REVOKE ALL ON public.statement_import_items FROM anon, authenticated;
GRANT ALL ON public.statement_import_batches TO service_role;
GRANT ALL ON public.statement_import_items TO service_role;
CREATE INDEX expenses_import_batch_fk_idx ON public.expenses(import_batch_id);
CREATE INDEX incomes_import_batch_fk_idx ON public.incomes(import_batch_id);