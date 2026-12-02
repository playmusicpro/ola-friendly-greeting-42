ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_expires_at timestamptz;

CREATE TABLE public.mp_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  email text NOT NULL,
  offer_key text NOT NULL,
  plan_type text NOT NULL,
  plan_label text NOT NULL DEFAULT 'free',
  period text,
  amount_cents bigint NOT NULL,
  currency text NOT NULL DEFAULT 'BRL',
  coupon_code text,
  status text NOT NULL DEFAULT 'pending',
  status_detail text,
  mp_preference_id text,
  mp_payment_id text UNIQUE,
  paid_at timestamptz,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mp_payments_email_idx ON public.mp_payments (lower(email));
GRANT SELECT ON public.mp_payments TO authenticated;
GRANT ALL ON public.mp_payments TO service_role;
ALTER TABLE public.mp_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own mp payments" ON public.mp_payments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER mp_payments_updated BEFORE UPDATE ON public.mp_payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
COMMENT ON TABLE public.mp_payments IS E'@graphql({"omit": true})';

CREATE OR REPLACE FUNCTION public.guard_profile_plan_fields()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF session_user NOT IN ('service_role', 'postgres', 'supabase_admin', 'supabase_auth_admin') THEN
    IF TG_OP = 'INSERT' THEN
      IF NOT public.is_admin(auth.uid()) THEN
        NEW.is_vip := false; NEW.vip_expires_at := NULL; NEW.vip_notes := NULL;
      END IF;
      RETURN NEW;
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status OR NEW.plan_type IS DISTINCT FROM OLD.plan_type OR NEW.plan_expires_at IS DISTINCT FROM OLD.plan_expires_at THEN
      RAISE EXCEPTION 'apenas o servico de pagamento pode alterar status ou plan_type';
    END IF;
    IF (NEW.is_vip IS DISTINCT FROM OLD.is_vip OR NEW.vip_expires_at IS DISTINCT FROM OLD.vip_expires_at OR NEW.vip_notes IS DISTINCT FROM OLD.vip_notes)
       AND NOT public.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'apenas administradores podem alterar o acesso VIP';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE p record;
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', 'nome do musico'))
  on conflict (id) do nothing;

  select * into p from public.mp_payments
   where user_id is null and status = 'approved' and lower(email) = lower(new.email)
   order by paid_at desc nulls last limit 1;
  if found then
    update public.profiles set status = 'active', plan_type = p.plan_type, plan = p.plan_label,
      plan_expires_at = case p.period when 'month' then coalesce(p.paid_at, now()) + interval '1 month'
                                      when 'year' then coalesce(p.paid_at, now()) + interval '1 year' else null end
     where id = new.id;
    update public.mp_payments set user_id = new.id, claimed_at = now()
     where user_id is null and status = 'approved' and lower(email) = lower(new.email);
  end if;
  return new;
end;
$function$;