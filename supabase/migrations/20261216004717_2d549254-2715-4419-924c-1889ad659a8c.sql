CREATE TABLE public.statement_import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_format text NOT NULL,
  file_sha256 text NOT NULL,
  financial_context text NOT NULL DEFAULT 'career',
  own_account_identifier text,
  period_start date,
  period_end date,
  status text NOT NULL DEFAULT 'preview',
  total_rows integer NOT NULL DEFAULT 0,
  selected_count integer NOT NULL DEFAULT 0,
  imported_count integer NOT NULL DEFAULT 0,
  linked_count integer NOT NULL DEFAULT 0,
  duplicate_count integer NOT NULL DEFAULT 0,
  matched_count integer NOT NULL DEFAULT 0,
  ai_status text NOT NULL DEFAULT 'pending',
  error_message text,
  confirmed_at timestamptz,
  undone_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.statement_import_batches TO authenticated;
GRANT ALL ON public.statement_import_batches TO service_role;
ALTER TABLE public.statement_import_batches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "statement_import_batches_owner_read" ON public.statement_import_batches
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.statement_import_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.statement_import_batches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  line_number integer NOT NULL,
  transaction_date date NOT NULL,
  original_description text NOT NULL,
  description text NOT NULL,
  amount numeric(14,2) NOT NULL,
  direction text NOT NULL,
  external_id text,
  fingerprint text NOT NULL,
  suggested_category text NOT NULL DEFAULT 'outros',
  suggested_context text NOT NULL DEFAULT 'career',
  is_own_transfer boolean NOT NULL DEFAULT false,
  duplicate_of_item_id uuid REFERENCES public.statement_import_items(id) ON DELETE SET NULL,
  match_type text,
  match_id text,
  match_label text,
  status text NOT NULL DEFAULT 'pending',
  imported_expense_id uuid,
  imported_income_id uuid,
  transfer_pair_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.statement_import_items TO authenticated;
GRANT ALL ON public.statement_import_items TO service_role;
ALTER TABLE public.statement_import_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "statement_import_items_owner_read" ON public.statement_import_items
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE INDEX statement_import_batches_user_created_idx ON public.statement_import_batches(user_id, created_at DESC);
CREATE INDEX statement_import_items_batch_line_idx ON public.statement_import_items(batch_id, line_number);
CREATE INDEX statement_import_items_user_fingerprint_idx ON public.statement_import_items(user_id, fingerprint);
CREATE INDEX statement_import_items_duplicate_idx ON public.statement_import_items(duplicate_of_item_id);

DROP TRIGGER IF EXISTS statement_import_batches_updated_at ON public.statement_import_batches;
CREATE TRIGGER statement_import_batches_updated_at BEFORE UPDATE ON public.statement_import_batches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS statement_import_items_updated_at ON public.statement_import_items;
CREATE TRIGGER statement_import_items_updated_at BEFORE UPDATE ON public.statement_import_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.expenses ADD COLUMN financial_context text NOT NULL DEFAULT 'career';
ALTER TABLE public.expenses ADD COLUMN import_batch_id uuid REFERENCES public.statement_import_batches(id) ON DELETE SET NULL;
ALTER TABLE public.expenses ADD COLUMN import_item_id uuid REFERENCES public.statement_import_items(id) ON DELETE SET NULL;
ALTER TABLE public.expenses ADD COLUMN import_fingerprint text;
ALTER TABLE public.expenses ADD COLUMN external_id text;
ALTER TABLE public.expenses ADD COLUMN transfer_pair_id uuid;
ALTER TABLE public.expenses ADD COLUMN internal_transfer boolean NOT NULL DEFAULT false;
ALTER TABLE public.incomes ADD COLUMN financial_context text NOT NULL DEFAULT 'career';
ALTER TABLE public.incomes ADD COLUMN import_batch_id uuid REFERENCES public.statement_import_batches(id) ON DELETE SET NULL;
ALTER TABLE public.incomes ADD COLUMN import_item_id uuid REFERENCES public.statement_import_items(id) ON DELETE SET NULL;
ALTER TABLE public.incomes ADD COLUMN import_fingerprint text;
ALTER TABLE public.incomes ADD COLUMN external_id text;
ALTER TABLE public.incomes ADD COLUMN transfer_pair_id uuid;
ALTER TABLE public.incomes ADD COLUMN internal_transfer boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX expenses_import_item_unique_idx ON public.expenses(import_item_id) WHERE import_item_id IS NOT NULL;
CREATE UNIQUE INDEX incomes_import_item_unique_idx ON public.incomes(import_item_id) WHERE import_item_id IS NOT NULL;
CREATE INDEX expenses_import_batch_idx ON public.expenses(user_id, import_batch_id) WHERE import_batch_id IS NOT NULL;
CREATE INDEX incomes_import_batch_idx ON public.incomes(user_id, import_batch_id) WHERE import_batch_id IS NOT NULL;
CREATE INDEX expenses_transfer_pair_idx ON public.expenses(transfer_pair_id) WHERE transfer_pair_id IS NOT NULL;
CREATE INDEX incomes_transfer_pair_idx ON public.incomes(transfer_pair_id) WHERE transfer_pair_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.confirm_statement_import(p_user_id uuid, p_batch_id uuid, p_items jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_batch public.statement_import_batches%ROWTYPE;
  v_db public.statement_import_items%ROWTYPE;
  v_item jsonb;
  v_action text;
  v_direction text;
  v_context text;
  v_category text;
  v_description text;
  v_date date;
  v_amount numeric(14,2);
  v_expense_id uuid;
  v_income_id uuid;
  v_pair_id uuid;
  v_selected integer := 0;
  v_imported integer := 0;
  v_linked integer := 0;
BEGIN
  IF p_user_id IS NULL OR p_batch_id IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Dados de confirmação inválidos.';
  END IF;

  SELECT * INTO v_batch FROM public.statement_import_batches
    WHERE id = p_batch_id AND user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lote não encontrado.'; END IF;
  IF v_batch.status <> 'preview' THEN RAISE EXCEPTION 'Este lote já foi processado.'; END IF;
  IF jsonb_array_length(p_items) <> v_batch.total_rows THEN
    RAISE EXCEPTION 'A revisão está incompleta. Analise o arquivo novamente.';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_db FROM public.statement_import_items
      WHERE id = (v_item->>'id')::uuid AND batch_id = p_batch_id AND user_id = p_user_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Um item não pertence a este lote.'; END IF;

    IF NOT coalesce((v_item->>'selected')::boolean, false) THEN
      UPDATE public.statement_import_items SET status = 'skipped' WHERE id = v_db.id;
      CONTINUE;
    END IF;

    v_selected := v_selected + 1;
    v_action := coalesce(v_item->>'action', 'import');
    v_direction := v_item->>'direction';
    v_context := v_item->>'context';
    v_category := left(trim(v_item->>'category'), 80);
    v_description := left(trim(v_item->>'description'), 240);
    v_date := (v_item->>'date')::date;
    v_amount := round((v_item->>'amount')::numeric, 2);

    IF v_direction NOT IN ('in','out') OR v_context NOT IN ('career','personal') THEN
      RAISE EXCEPTION 'Tipo ou destino inválido na linha %.', v_db.line_number;
    END IF;
    IF v_amount <= 0 OR v_amount > 999999999999 OR length(v_description) < 2 OR length(v_category) < 1 THEN
      RAISE EXCEPTION 'Revise descrição, categoria e valor na linha %.', v_db.line_number;
    END IF;
    IF v_action = 'link' THEN
      IF v_db.match_id IS NULL OR v_db.match_type IS NULL THEN
        RAISE EXCEPTION 'Não há lançamento para vincular na linha %.', v_db.line_number;
      END IF;
      UPDATE public.statement_import_items SET status = 'linked', description = v_description,
        transaction_date = v_date, amount = v_amount, direction = v_direction,
        suggested_context = v_context, suggested_category = v_category WHERE id = v_db.id;
      v_linked := v_linked + 1;
      CONTINUE;
    END IF;
    IF v_action <> 'import' THEN RAISE EXCEPTION 'Ação inválida na linha %.', v_db.line_number; END IF;

    v_expense_id := NULL;
    v_income_id := NULL;
    v_pair_id := NULL;

    IF v_direction = 'in' THEN
      INSERT INTO public.incomes (user_id, descricao, valor, data, categoria, source, financial_context,
        import_batch_id, import_item_id, import_fingerprint, external_id, internal_transfer)
      VALUES (p_user_id, v_description, v_amount, v_date, v_category,
        CASE WHEN v_category = 'aulas' THEN 'lessons' WHEN v_category = 'freelance' THEN 'freelance' ELSE 'other' END,
        v_context, p_batch_id, v_db.id, v_db.fingerprint, v_db.external_id, false)
      RETURNING id INTO v_income_id;
    ELSE
      INSERT INTO public.expenses (user_id, descricao, categoria, valor, data, origin, financial_context,
        import_batch_id, import_item_id, import_fingerprint, external_id, internal_transfer)
      VALUES (p_user_id, v_description, v_category, v_amount, v_date, 'statement_import', v_context,
        p_batch_id, v_db.id, v_db.fingerprint, v_db.external_id, v_db.is_own_transfer)
      RETURNING id INTO v_expense_id;

      IF v_db.is_own_transfer THEN
        v_pair_id := gen_random_uuid();
        UPDATE public.expenses SET transfer_pair_id = v_pair_id WHERE id = v_expense_id;
        INSERT INTO public.incomes (user_id, descricao, valor, data, categoria, source, financial_context,
          import_batch_id, import_item_id, import_fingerprint, external_id, transfer_pair_id, internal_transfer)
        VALUES (p_user_id, v_description, v_amount, v_date, v_category, 'other',
          CASE WHEN v_context = 'career' THEN 'personal' ELSE 'career' END,
          p_batch_id, v_db.id, v_db.fingerprint || ':destino', v_db.external_id, v_pair_id, true)
        RETURNING id INTO v_income_id;
      END IF;
    END IF;

    UPDATE public.statement_import_items SET status = 'imported', description = v_description,
      transaction_date = v_date, amount = v_amount, direction = v_direction,
      suggested_context = v_context, suggested_category = v_category,
      imported_expense_id = v_expense_id, imported_income_id = v_income_id, transfer_pair_id = v_pair_id
      WHERE id = v_db.id;
    v_imported := v_imported + 1;
  END LOOP;

  UPDATE public.statement_import_batches SET status = 'confirmed', confirmed_at = now(),
    selected_count = v_selected, imported_count = v_imported, linked_count = v_linked WHERE id = p_batch_id;
  RETURN jsonb_build_object('selected', v_selected, 'imported', v_imported, 'linked', v_linked);
END;
$$;
REVOKE ALL ON FUNCTION public.confirm_statement_import(uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_statement_import(uuid, uuid, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.undo_statement_import(p_user_id uuid, p_batch_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_batch public.statement_import_batches%ROWTYPE;
  v_expenses integer;
  v_incomes integer;
BEGIN
  SELECT * INTO v_batch FROM public.statement_import_batches
    WHERE id = p_batch_id AND user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lote não encontrado.'; END IF;
  IF v_batch.status <> 'confirmed' THEN RAISE EXCEPTION 'Somente a última importação confirmada pode ser desfeita.'; END IF;
  IF EXISTS (SELECT 1 FROM public.statement_import_batches WHERE user_id = p_user_id AND status = 'confirmed' AND created_at > v_batch.created_at) THEN
    RAISE EXCEPTION 'Desfaça primeiro a importação mais recente.';
  END IF;

  DELETE FROM public.expenses WHERE user_id = p_user_id AND import_batch_id = p_batch_id;
  GET DIAGNOSTICS v_expenses = ROW_COUNT;
  DELETE FROM public.incomes WHERE user_id = p_user_id AND import_batch_id = p_batch_id;
  GET DIAGNOSTICS v_incomes = ROW_COUNT;
  UPDATE public.statement_import_items SET status = 'undone' WHERE batch_id = p_batch_id AND status IN ('imported','linked','skipped');
  UPDATE public.statement_import_batches SET status = 'undone', undone_at = now() WHERE id = p_batch_id;
  RETURN jsonb_build_object('expenses', v_expenses, 'incomes', v_incomes);
END;
$$;
REVOKE ALL ON FUNCTION public.undo_statement_import(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.undo_statement_import(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION private.reset_user_data(p_email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE uid uuid := auth.uid(); mail text;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sessão expirada. Entre novamente.'; END IF;
 SELECT email INTO mail FROM auth.users WHERE id = uid;
 IF mail IS NULL OR lower(trim(p_email)) <> lower(mail) THEN RAISE EXCEPTION 'O e-mail informado não corresponde à sua conta'; END IF;
 DELETE FROM public.setlist_songs WHERE user_id = uid;
 DELETE FROM public.setlists WHERE user_id = uid;
 DELETE FROM public.songs WHERE user_id = uid;
 DELETE FROM public.events WHERE user_id = uid;
 DELETE FROM public.expenses WHERE user_id = uid;
 DELETE FROM public.incomes WHERE user_id = uid;
 DELETE FROM public.statement_import_items WHERE user_id = uid;
 DELETE FROM public.statement_import_batches WHERE user_id = uid;
 DELETE FROM public.financial_goal_transactions WHERE user_id = uid;
 DELETE FROM public.financial_goals WHERE user_id = uid;
 DELETE FROM public.piggy_bank_transactions WHERE user_id = uid;
 DELETE FROM public.piggy_banks WHERE user_id = uid;
 DELETE FROM public.fixed_expenses WHERE user_id = uid;
 DELETE FROM public.projects WHERE user_id = uid;
 DELETE FROM public.notification_logs WHERE user_id = uid;
 DELETE FROM public.shows WHERE user_id = uid;
END $$;
REVOKE ALL ON FUNCTION private.reset_user_data(text) FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.reset_user_data(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.reset_user_data(p_email text)
RETURNS void LANGUAGE sql SET search_path TO '' AS $$ SELECT private.reset_user_data(p_email); $$;
REVOKE ALL ON FUNCTION public.reset_user_data(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_user_data(text) TO authenticated;