CREATE OR REPLACE FUNCTION public.sync_manual_pro_labore()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM set_config('app.pro_labore_sync', 'on', true);
    DELETE FROM public.incomes
    WHERE user_id = OLD.user_id
      AND transfer_pair_id = OLD.id
      AND internal_transfer = true
      AND import_item_id IS NULL;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  IF NEW.financial_context = 'career'
    AND NEW.import_item_id IS NULL
    AND NEW.origin IS NULL
    AND regexp_replace(lower(trim(NEW.categoria)), '[[:space:]-]', '', 'g') IN ('prólabore', 'prolabore') THEN
    PERFORM set_config('app.pro_labore_sync', 'on', true);
    INSERT INTO public.incomes (
      user_id, descricao, valor, data, categoria, source,
      financial_context, transfer_pair_id, internal_transfer
    ) VALUES (
      NEW.user_id, NEW.descricao, NEW.valor, NEW.data, 'prolabore', 'other',
      'personal', NEW.id, true
    );
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.guard_manual_pro_labore_income()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF OLD.internal_transfer
    AND OLD.transfer_pair_id IS NOT NULL
    AND OLD.import_item_id IS NULL
    AND coalesce(current_setting('app.pro_labore_sync', true), '') <> 'on'
    AND coalesce(current_setting('app.statement_import_mutation', true), '') <> 'on' THEN
    RAISE EXCEPTION 'Gerencie esta entrada pela despesa de Pró-labore na Carreira.';
  END IF;
  RETURN OLD;
END;
$function$;

REVOKE ALL ON FUNCTION public.sync_manual_pro_labore() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_manual_pro_labore_income() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_manual_pro_labore() TO service_role;
GRANT EXECUTE ON FUNCTION public.guard_manual_pro_labore_income() TO service_role;

DROP TRIGGER IF EXISTS sync_manual_pro_labore ON public.expenses;
CREATE TRIGGER sync_manual_pro_labore
AFTER INSERT OR UPDATE OR DELETE ON public.expenses
FOR EACH ROW EXECUTE FUNCTION public.sync_manual_pro_labore();

DROP TRIGGER IF EXISTS guard_manual_pro_labore_income ON public.incomes;
CREATE TRIGGER guard_manual_pro_labore_income
BEFORE UPDATE OR DELETE ON public.incomes
FOR EACH ROW EXECUTE FUNCTION public.guard_manual_pro_labore_income();