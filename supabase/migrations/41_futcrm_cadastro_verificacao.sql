-- =============================================================================
-- 41 - FutCRM - Cadastro com confirmação por e-mail OU celular
-- Aplicar no SQL Editor do Supabase. Idempotente.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Códigos SMS (hash no banco, nunca o código em texto)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.sms_verification_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  phone_e164 TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sms_verification_codes_lookup
  ON public.sms_verification_codes (email, phone_e164, created_at DESC);

ALTER TABLE public.sms_verification_codes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.sms_verification_codes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.sms_verification_codes TO service_role;

-- -----------------------------------------------------------------------------
-- 2. create_organization: aceita e-mail OU celular confirmados
--    Preserva trial de 7 dias, anti-abuso e não duplica assinaturas.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT,
  org_plan TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_org_id UUID;
  v_user_email TEXT;
  v_user_phone TEXT;
  v_email_confirmed_at TIMESTAMPTZ;
  v_phone_confirmed_at TIMESTAMPTZ;
  v_sub_status TEXT := 'expired';
  v_trial_ends TIMESTAMPTZ := NULL;
  v_claim_id UUID;
  v_phone_claim_id UUID;
  v_is_super_admin BOOLEAN;
  v_email_hash TEXT;
  v_phone_hash TEXT;
  v_historico_existente INTEGER;
  v_email_ok BOOLEAN;
  v_phone_ok BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  IF org_name IS NULL OR pg_catalog.btrim(org_name) = '' THEN
    RAISE EXCEPTION 'Nome da organização inválido';
  END IF;

  IF org_plan NOT IN ('basico', 'premium') THEN
    RAISE EXCEPTION 'Plano inválido. Use "basico" ou "premium".';
  END IF;

  SELECT email, phone, email_confirmed_at, phone_confirmed_at
    INTO v_user_email, v_user_phone, v_email_confirmed_at, v_phone_confirmed_at
    FROM auth.users
   WHERE id = auth.uid();

  v_email_ok := v_email_confirmed_at IS NOT NULL;
  v_phone_ok := v_phone_confirmed_at IS NOT NULL;

  IF NOT v_email_ok AND NOT v_phone_ok THEN
    RAISE EXCEPTION 'Confirme e-mail ou celular antes de criar o racha.';
  END IF;

  v_is_super_admin := public.is_platform_admin();
  v_email_hash := public.hash_identity(v_user_email);

  IF NOT v_is_super_admin THEN
    SELECT count(*)
      INTO v_historico_existente
      FROM public.trial_claims
     WHERE email_hash = v_email_hash OR user_id = auth.uid();

    IF v_historico_existente > 0 THEN
      IF v_phone_ok AND v_user_phone IS NOT NULL THEN
        PERFORM public.register_verified_trial_phone();
      END IF;
    ELSE
      IF v_phone_ok AND v_user_phone IS NOT NULL THEN
        v_phone_hash := public.hash_identity(public.normalize_phone_e164_br(v_user_phone));
      END IF;

      INSERT INTO public.trial_claims (
        user_id, email_hash, trial_started_at, trial_ends_at, phone_hash
      ) VALUES (
        auth.uid(), v_email_hash, NULL, NULL, v_phone_hash
      )
      ON CONFLICT DO NOTHING
      RETURNING id INTO v_claim_id;

      IF v_claim_id IS NOT NULL THEN
        IF v_phone_hash IS NOT NULL THEN
          INSERT INTO public.trial_phone_claims (
            trial_claim_id, user_id, phone_hash, verified_at
          ) VALUES (
            v_claim_id, auth.uid(), v_phone_hash, v_phone_confirmed_at
          )
          ON CONFLICT DO NOTHING
          RETURNING id INTO v_phone_claim_id;
        END IF;

        v_sub_status := 'trial';
        v_trial_ends := CURRENT_TIMESTAMP + interval '7 days';

        UPDATE public.trial_claims
           SET trial_started_at = CURRENT_TIMESTAMP,
               trial_ends_at = v_trial_ends,
               phone_hash = v_phone_hash
         WHERE id = v_claim_id;
      END IF;
    END IF;
  ELSE
    v_sub_status := 'trial';
    v_trial_ends := CURRENT_TIMESTAMP + interval '7 days';
  END IF;

  INSERT INTO public.organizations (
    name, plan_type, subscription_status, trial_ends_at, status_assinatura, paid_until
  ) VALUES (
    org_name,
    org_plan,
    v_sub_status,
    pg_catalog.coalesce(v_trial_ends, CURRENT_TIMESTAMP - interval '1 second'),
    CASE WHEN v_sub_status = 'trial' THEN 'trial' ELSE 'bloqueado' END,
    NULL
  )
  RETURNING id INTO new_org_id;

  IF v_claim_id IS NOT NULL THEN
    UPDATE public.trial_claims SET organization_id = new_org_id WHERE id = v_claim_id;
  END IF;
  IF v_phone_claim_id IS NOT NULL THEN
    UPDATE public.trial_phone_claims SET organization_id = new_org_id WHERE id = v_phone_claim_id;
  END IF;

  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');

  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, current_period_start, current_period_end, cancel_at_period_end
  ) VALUES (
    new_org_id, org_plan, v_sub_status, CURRENT_TIMESTAMP, v_trial_ends, false
  );

  RETURN new_org_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) TO authenticated;

-- Wrapper de compatibilidade
CREATE OR REPLACE FUNCTION public.create_organization(org_name TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN public.create_organization(org_name, 'premium');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;

-- =============================================================================
-- FIM
-- =============================================================================
