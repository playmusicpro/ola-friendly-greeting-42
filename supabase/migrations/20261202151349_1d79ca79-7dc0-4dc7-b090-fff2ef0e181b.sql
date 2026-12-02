REVOKE ALL ON public.mp_payments FROM anon, authenticated;
DROP POLICY IF EXISTS "Users read own mp payments" ON public.mp_payments;