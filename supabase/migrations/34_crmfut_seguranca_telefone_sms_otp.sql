-- ==========================================
-- 34 - CRMFUT - Segurança Telefone e SMS OTP (FINAL)
-- ==========================================

-- 1. Verificação de pré-condições em auth.users
DO $$
DECLARE
  v_col_count INTEGER;
BEGIN
  SELECT count(*) INTO v_col_count
  FROM information_schema.columns
  WHERE table_schema = 'auth' 
    AND table_name = 'users' 
    AND column_name IN ('phone_change', 'phone_change_token', 'phone_change_sent_at');

  IF v_col_count < 3 THEN
    RAISE EXCEPTION 'Faltam colunas (phone_change, phone_change_token, phone_change_sent_at) em auth.users. Migration abortada.';
  END IF;
END;
$$;

-- 2. Tabela de Histórico Permanente de Telefones (trial_phone_claims)
CREATE TABLE IF NOT EXISTS public.trial_phone_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trial_claim_id UUID REFERENCES public.trial_claims(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  phone_hash TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_trial_phone_claims_hash UNIQUE (phone_hash)
);

CREATE INDEX IF NOT EXISTS idx_trial_phone_claims_trial_claim_id ON public.trial_phone_claims(trial_claim_id);
CREATE INDEX IF NOT EXISTS idx_trial_phone_claims_user_id ON public.trial_phone_claims(user_id);
CREATE INDEX IF NOT EXISTS idx_trial_phone_claims_organization_id ON public.trial_phone_claims(organization_id);

ALTER TABLE public.trial_phone_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.trial_phone_claims FROM PUBLIC;
REVOKE ALL PRIVILEGES ON TABLE public.trial_phone_claims FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.trial_phone_claims FROM authenticated;

-- 3. Normalização rigorosa do Telefone (E.164 BR)
CREATE OR REPLACE FUNCTION public.normalize_phone_e164_br(p_phone TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_clean TEXT;
  v_local_11 TEXT;
  v_ddd TEXT;
BEGIN
  IF p_phone IS NULL THEN RETURN NULL; END IF;
  
  -- Rejeita entrada vazia
  IF pg_catalog.btrim(p_phone) = '' THEN
    RAISE EXCEPTION 'Telefone não pode ser vazio.';
  END IF;

  -- Rejeita caracteres inválidos antes de remover
  IF p_phone ~ '[a-zA-Z]' THEN
    RAISE EXCEPTION 'Telefone não pode conter letras.';
  END IF;
  
  IF p_phone ~ '[^\d\+\(\)\s\-]' THEN
    RAISE EXCEPTION 'Telefone contém caracteres não permitidos.';
  END IF;

  v_clean := pg_catalog.regexp_replace(p_phone, '[^\d+]', '', 'g');
  
  -- Identifica o formato e extrai apenas os 11 dígitos locais (DDD + 9 numero)
  IF v_clean ~ '^\+55\d{11}$' THEN
    v_local_11 := pg_catalog.substring(v_clean from 4);
  ELSIF v_clean ~ '^55\d{11}$' THEN
    v_local_11 := pg_catalog.substring(v_clean from 3);
  ELSIF v_clean ~ '^\d{11}$' THEN
    v_local_11 := v_clean;
  ELSE
    RAISE EXCEPTION 'Formato de celular inválido (Tamanho incorreto ou Fixo).';
  END IF;

  -- Valida se o primeiro dígito do número (após o DDD) é 9
  IF pg_catalog.substring(v_local_11 from 3 for 1) != '9' THEN
    RAISE EXCEPTION 'O número de celular deve começar com 9.';
  END IF;

  -- Valida DDDs reais brasileiros
  v_ddd := pg_catalog.substring(v_local_11 from 1 for 2);
  IF NOT v_ddd ~ '^(11|12|13|14|15|16|17|18|19|21|22|24|27|28|31|32|33|34|35|37|38|41|42|43|44|45|46|47|48|49|51|53|54|55|61|62|63|64|65|66|67|68|69|71|73|74|75|77|79|81|82|83|84|85|86|87|88|89|91|92|93|94|95|96|97|98|99)$' THEN
    RAISE EXCEPTION 'DDD inválido (%s).', v_ddd;
  END IF;

  RETURN '+55' || v_local_11;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.normalize_phone_e164_br(TEXT) FROM PUBLIC;

-- 4. Função: Atualizar Histórico de Telefone de Cliente Antigo
CREATE OR REPLACE FUNCTION public.register_verified_trial_phone()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_email TEXT;
  v_phone TEXT;
  v_phone_confirmed_at TIMESTAMPTZ;
  v_email_hash TEXT;
  v_historical_claim_id UUID;
  v_org_id UUID;
  v_phone_hash TEXT;
  v_existing_claim_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RETURN 'not_authenticated'; END IF;

  SELECT email, phone, phone_confirmed_at 
  INTO v_email, v_phone, v_phone_confirmed_at
  FROM auth.users WHERE id = v_user_id;

  IF v_phone IS NULL OR v_phone_confirmed_at IS NULL THEN
    RETURN 'no_verified_phone';
  END IF;

  v_email_hash := public.hash_identity(v_email);

  SELECT id, organization_id INTO v_historical_claim_id, v_org_id
  FROM public.trial_claims
  WHERE user_id = v_user_id OR email_hash = v_email_hash
  ORDER BY created_at ASC LIMIT 1;

  IF v_historical_claim_id IS NULL THEN
    RETURN 'no_trial_history';
  END IF;

  v_phone_hash := public.hash_identity(public.normalize_phone_e164_br(v_phone));

  -- Checa idempotência / conflito
  SELECT trial_claim_id INTO v_existing_claim_id 
  FROM public.trial_phone_claims 
  WHERE phone_hash = v_phone_hash;

  IF v_existing_claim_id IS NOT NULL THEN
    IF v_existing_claim_id = v_historical_claim_id THEN
      RETURN 'already_registered';
    ELSE
      RETURN 'already_claimed';
    END IF;
  END IF;

  INSERT INTO public.trial_phone_claims (trial_claim_id, user_id, organization_id, phone_hash, verified_at)
  VALUES (v_historical_claim_id, v_user_id, v_org_id, v_phone_hash, v_phone_confirmed_at)
  ON CONFLICT DO NOTHING;

  RETURN 'registered';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.register_verified_trial_phone() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.register_verified_trial_phone() FROM anon;
GRANT EXECUTE ON FUNCTION public.register_verified_trial_phone() TO authenticated;

-- 5. Função: Criar Organização (Fail-Closed, Append-Only Trial)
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
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  
  IF org_name IS NULL OR pg_catalog.btrim(org_name) = '' THEN 
    RAISE EXCEPTION 'Nome da organização inválido'; 
  END IF;
  IF org_plan NOT IN ('basico', 'premium') THEN
    RAISE EXCEPTION 'Plano inválido. Use "basico" ou "premium".';
  END IF;

  SELECT email, email_confirmed_at, phone, phone_confirmed_at 
  INTO v_user_email, v_email_confirmed_at, v_user_phone, v_phone_confirmed_at 
  FROM auth.users WHERE id = auth.uid();

  IF v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Para iniciar o período gratuito ou criar uma organização, o e-mail deve estar confirmado.';
  END IF;

  v_is_super_admin := public.is_platform_admin();
  v_email_hash := public.hash_identity(v_user_email);

  IF NOT v_is_super_admin THEN
    SELECT count(*) INTO v_historico_existente FROM public.trial_claims WHERE email_hash = v_email_hash OR user_id = auth.uid();
    
    IF v_historico_existente > 0 THEN
      -- Cliente com histórico: Pode criar a organização (expired). Adiciona telefone ao histórico se existir.
      IF v_user_phone IS NOT NULL AND v_phone_confirmed_at IS NOT NULL THEN
        PERFORM public.register_verified_trial_phone();
      END IF;
    ELSE
      -- Candidato Novo: Requisito MÁXIMO ANTES DO INSERT
      IF v_user_phone IS NULL OR v_phone_confirmed_at IS NULL THEN
        RAISE EXCEPTION 'Confirmação de celular obrigatória para novos trials.';
      END IF;

      v_phone_hash := public.hash_identity(public.normalize_phone_e164_br(v_user_phone));

      -- Tentativa Atômica de Email/User
      INSERT INTO public.trial_claims (
        user_id, email_hash, trial_started_at, trial_ends_at, phone_hash
      )
      VALUES (
        auth.uid(), v_email_hash, NULL, NULL, NULL
      )
      ON CONFLICT DO NOTHING
      RETURNING id INTO v_claim_id;

      IF v_claim_id IS NOT NULL THEN
        -- Conseguiu claim de email, agora tenta o de telefone
        INSERT INTO public.trial_phone_claims (
          trial_claim_id, user_id, phone_hash, verified_at
        )
        VALUES (
          v_claim_id, auth.uid(), v_phone_hash, v_phone_confirmed_at
        )
        ON CONFLICT DO NOTHING
        RETURNING id INTO v_phone_claim_id;

        IF v_phone_claim_id IS NOT NULL THEN
          -- Sucesso Duplo! Aprova o Trial.
          v_sub_status := 'trial';
          v_trial_ends := CURRENT_TIMESTAMP + interval '7 days';
          
          -- Finaliza o Claim
          UPDATE public.trial_claims 
          SET trial_started_at = CURRENT_TIMESTAMP, 
              trial_ends_at = v_trial_ends,
              phone_hash = v_phone_hash
          WHERE id = v_claim_id;
        END IF;
      END IF;
    END IF;
  ELSE
    -- Super ADM Ganha Trial Direto
    v_sub_status := 'trial';
    v_trial_ends := CURRENT_TIMESTAMP + interval '7 days';
  END IF;

  -- 3. INSERT ORGANIZATION DEPOIS DA LÓGICA (Default Seguro: expired / NULL)
  INSERT INTO public.organizations (name, plan_type, subscription_status, trial_ends_at) 
  VALUES (org_name, org_plan, v_sub_status, v_trial_ends) 
  RETURNING id INTO new_org_id;

  -- Atualizar org nos claims pendentes se houver sucesso
  IF v_claim_id IS NOT NULL THEN
    UPDATE public.trial_claims SET organization_id = new_org_id WHERE id = v_claim_id;
  END IF;

  IF v_phone_claim_id IS NOT NULL THEN
    UPDATE public.trial_phone_claims SET organization_id = new_org_id WHERE id = v_phone_claim_id;
  END IF;

  -- Resto do Setup
  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');
  
  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, current_period_start, current_period_end, cancel_at_period_end
  )
  VALUES (new_org_id, org_plan, v_sub_status, CURRENT_TIMESTAMP, v_trial_ends, false);

  RETURN new_org_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) TO authenticated;

-- Wrapper
CREATE OR REPLACE FUNCTION public.create_organization(org_name TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN public.create_organization(org_name, 'basico');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;

-- 6. check_trial_eligibility Atualizado
CREATE OR REPLACE FUNCTION public.check_trial_eligibility()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email_hash TEXT;
  v_phone_hash TEXT;
  v_count INTEGER;
  v_user_id UUID;
  v_email TEXT;
  v_phone TEXT;
  v_phone_confirmed_at TIMESTAMPTZ;
  v_email_confirmed_at TIMESTAMPTZ;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RETURN FALSE; END IF;
  IF public.is_platform_admin() THEN RETURN TRUE; END IF;
  
  SELECT email, email_confirmed_at, phone, phone_confirmed_at 
  INTO v_email, v_email_confirmed_at, v_phone, v_phone_confirmed_at 
  FROM auth.users WHERE id = v_user_id;
  
  IF v_email IS NULL OR v_email_confirmed_at IS NULL THEN RETURN FALSE; END IF;
  
  v_email_hash := public.hash_identity(v_email);
  SELECT count(*) INTO v_count FROM public.trial_claims WHERE email_hash = v_email_hash OR user_id = v_user_id;
  IF v_count > 0 THEN RETURN FALSE; END IF;

  IF v_phone IS NULL OR v_phone_confirmed_at IS NULL THEN RETURN FALSE; END IF;
  v_phone_hash := public.hash_identity(public.normalize_phone_e164_br(v_phone));
  SELECT count(*) INTO v_count FROM public.trial_phone_claims WHERE phone_hash = v_phone_hash;
  
  RETURN v_count = 0;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.check_trial_eligibility() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_trial_eligibility() FROM anon;
GRANT EXECUTE ON FUNCTION public.check_trial_eligibility() TO authenticated;

-- 7. Cleanup de Alterações Pendentes de Telefone (stale phone_change)
CREATE OR REPLACE FUNCTION public.cleanup_stale_phone_changes()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Não altera phone nem phone_confirmed_at. Limpa apenas os metadados de troca pendente.
  UPDATE auth.users
  SET phone_change = '',
      phone_change_token = '',
      phone_change_sent_at = NULL
  WHERE phone_change_sent_at < (CURRENT_TIMESTAMP - INTERVAL '15 minutes');
END;
$$;
REVOKE ALL PRIVILEGES ON FUNCTION public.cleanup_stale_phone_changes() FROM PUBLIC;
REVOKE ALL PRIVILEGES ON FUNCTION public.cleanup_stale_phone_changes() FROM anon;
REVOKE ALL PRIVILEGES ON FUNCTION public.cleanup_stale_phone_changes() FROM authenticated;

-- 8. Agendamento do PG_CRON com segurança
DO $$
DECLARE
  v_job_id BIGINT;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_extension
    WHERE extname = 'pg_cron'
  ) THEN
    RAISE EXCEPTION 'A extensão pg_cron não está instalada no banco. Abortando Migration para manter segurança ativa.';
  END IF;

  SELECT jobid
  INTO v_job_id
  FROM cron.job
  WHERE jobname = 'crmfut_cleanup_stale_phone_changes'
  LIMIT 1;

  IF v_job_id IS NOT NULL THEN
    PERFORM cron.unschedule(v_job_id);
  END IF;

  PERFORM cron.schedule(
    'crmfut_cleanup_stale_phone_changes',
    '*/5 * * * *',
    'SELECT public.cleanup_stale_phone_changes();'
  );
END;
$$;
