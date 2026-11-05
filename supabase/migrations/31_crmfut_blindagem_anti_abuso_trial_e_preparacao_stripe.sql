-- ==========================================
-- 31 - CRMFUT - Blindagem Anti-Abuso Trial e Preparacao Stripe
-- ==========================================

-- 1. Habilitar pgcrypto para hash
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2. Tabela trial_claims
CREATE TABLE IF NOT EXISTS public.trial_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  email_hash TEXT NOT NULL,
  phone_hash TEXT,
  stripe_card_fingerprint_hash TEXT,
  stripe_customer_id TEXT,
  stripe_payment_method_id TEXT,
  trial_started_at TIMESTAMPTZ,
  trial_ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_trial_claims_email_hash UNIQUE (email_hash),
  CONSTRAINT uq_trial_claims_user_id UNIQUE (user_id)
);

-- RLS
ALTER TABLE public.trial_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Leitura do proprio historico de trial" ON public.trial_claims;
-- Tabela 100% blindada para o frontend. Leitura e escrita ocorrem somente via SECURITY DEFINER ou service_role.
REVOKE ALL PRIVILEGES ON TABLE public.trial_claims FROM PUBLIC;
REVOKE ALL PRIVILEGES ON TABLE public.trial_claims FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.trial_claims FROM authenticated;

-- 3. Função de hashing determinístico
CREATE OR REPLACE FUNCTION public.hash_identity(identity_value TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF identity_value IS NULL THEN RETURN NULL; END IF;
  RETURN pg_catalog.encode(extensions.digest(pg_catalog.lower(pg_catalog.btrim(identity_value)), 'sha256'), 'hex');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.hash_identity(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.hash_identity(TEXT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.hash_identity(TEXT) FROM authenticated;

-- 4. Função check_trial_eligibility (agora apenas para leitura passiva se necessário, o insert real define na criação)
CREATE OR REPLACE FUNCTION public.check_trial_eligibility()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email_hash TEXT;
  v_count INTEGER;
  v_user_id UUID;
  v_email TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RETURN FALSE; END IF;
  
  -- Super adm não consome trial, portanto ele é sempre 'elegível' na visualização, 
  -- mas o backend não gravará claim pra ele.
  IF public.is_platform_admin() THEN
    RETURN TRUE;
  END IF;
  
  SELECT email INTO v_email FROM auth.users WHERE id = v_user_id;
  IF v_email IS NULL THEN RETURN FALSE; END IF;
  
  v_email_hash := public.hash_identity(v_email);
  
  SELECT count(*) INTO v_count
  FROM public.trial_claims
  WHERE email_hash = v_email_hash OR user_id = v_user_id;
  
  IF v_count > 0 THEN
    RETURN FALSE;
  END IF;
  
  RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_trial_eligibility() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_trial_eligibility() FROM anon;
GRANT EXECUTE ON FUNCTION public.check_trial_eligibility() TO authenticated;

-- 5. Atualizar create_organization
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
  v_email_confirmed_at TIMESTAMPTZ;
  v_trial_ends TIMESTAMPTZ;
  v_sub_status TEXT;
  v_claim_id UUID;
  v_is_super_admin BOOLEAN;
BEGIN
  -- Autenticação
  IF auth.uid() IS NULL THEN 
    RAISE EXCEPTION 'Não autenticado'; 
  END IF;
  
  -- Validação do nome
  IF org_name IS NULL OR pg_catalog.btrim(org_name) = '' THEN 
    RAISE EXCEPTION 'Nome da organização inválido'; 
  END IF;
  
  -- Validação do plano
  IF org_plan NOT IN ('basico', 'premium') THEN
    RAISE EXCEPTION 'Plano inválido. Use "basico" ou "premium".';
  END IF;

  -- Obter e-mail do usuário logado e data de confirmação (auth.users)
  SELECT email, email_confirmed_at INTO v_user_email, v_email_confirmed_at FROM auth.users WHERE id = auth.uid();

  -- Se o e-mail não estiver confirmado, não podemos dar trial nem criar organização
  IF v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Para iniciar o período gratuito ou criar uma organização, o e-mail deve estar confirmado.';
  END IF;

  v_is_super_admin := public.is_platform_admin();

  -- Otimisticamente configurar como trial para inserir a organização e o subscription
  v_trial_ends := CURRENT_TIMESTAMP + interval '7 days';
  v_sub_status := 'trial';

  -- Criar organização (otimista)
  INSERT INTO public.organizations (name, plan_type, subscription_status, trial_ends_at) 
  VALUES (org_name, org_plan, v_sub_status, v_trial_ends) 
  RETURNING id INTO new_org_id;
  
  -- Lógica de concorrência e decisão final do trial baseada no INSERT
  IF NOT v_is_super_admin THEN
    -- Tentar inserir o claim. O banco irá falhar silenciosamente se violar UNIQUE (ON CONFLICT DO NOTHING)
    INSERT INTO public.trial_claims (
      user_id, organization_id, email_hash, trial_started_at, trial_ends_at
    )
    VALUES (
      auth.uid(), new_org_id, public.hash_identity(v_user_email), CURRENT_TIMESTAMP, v_trial_ends
    )
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_claim_id;

    -- Se v_claim_id for NULL, significa que o INSERT falhou (usuário ou hash de email já existe)
    IF v_claim_id IS NULL THEN
      -- Reverter a organização para expirada pois não conseguiu ganhar o claim
      v_sub_status := 'expired';
      v_trial_ends := NULL;
      
      UPDATE public.organizations
      SET subscription_status = v_sub_status, trial_ends_at = v_trial_ends
      WHERE id = new_org_id;
    END IF;
  END IF;

  -- Criar configurações padrão
  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  
  -- Registrar proprietário
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');
  
  -- Criar subscription com o status final decidido acima
  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, 
    current_period_start, current_period_end, cancel_at_period_end
  )
  VALUES (new_org_id, org_plan, v_sub_status, CURRENT_TIMESTAMP, v_trial_ends, false);

  RETURN new_org_id;
END;
$$;

-- 5.1 Atualizar grants da função principal (2 parâmetros)
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) TO authenticated;

-- 5.2 Recriar função wrapper (1 parâmetro)
CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN public.create_organization(org_name, 'basico');
END;
$$;

-- 5.3 Atualizar grants da função wrapper (1 parâmetro)
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;


-- 6. Backfill para clientes existentes (estratégia segura e determinística)
DO $$
DECLARE
  rec RECORD;
  v_email TEXT;
  v_hash TEXT;
  v_started_at TIMESTAMPTZ;
BEGIN
  -- Usamos DISTINCT ON (om.user_id) ordenando pelo created_at ASC para pegar a org mais antiga de cada usuário
  FOR rec IN
    SELECT DISTINCT ON (om.user_id)
      o.id as org_id, 
      om.user_id, 
      o.trial_ends_at,
      o.created_at
    FROM public.organizations o
    JOIN public.organization_members om ON om.organization_id = o.id AND om.role = 'proprietario'
    WHERE o.trial_ends_at IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM crmfut_internal.platform_admins pa WHERE pa.user_id = om.user_id AND pa.active = true
      )
    ORDER BY om.user_id, o.created_at ASC
  LOOP
    SELECT email INTO v_email FROM auth.users WHERE id = rec.user_id;
    IF v_email IS NOT NULL THEN
      v_hash := public.hash_identity(v_email);
      
      -- Deduz a data de início do trial como 7 dias antes do término (se fizer sentido histórico) ou o próprio created_at
      -- Como segurança, pegamos o MAX entre o created_at e trial_ends_at - 7 days.
      v_started_at := GREATEST(rec.created_at, rec.trial_ends_at - interval '7 days');
      
      -- Tenta inserir o claim se não existir conflito
      INSERT INTO public.trial_claims (
        user_id, organization_id, email_hash, trial_started_at, trial_ends_at, created_at
      ) VALUES (
        rec.user_id, rec.org_id, v_hash, v_started_at, rec.trial_ends_at, rec.created_at
      ) ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END;
$$;

-- 7. Impedir alteração direta de campos comerciais pelo frontend (Organizations)
CREATE OR REPLACE FUNCTION public.prevent_organization_commercial_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  -- 1. Permite alteração se for role interna oficial (postgres, service_role, supabase_admin)
  -- SECURITY INVOKER garante que current_role seja a real origem da chamada.
  IF current_role IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- 2. Permite alteração se for via API autenticada por chave service_role (Edge Functions / Cron)
  IF pg_catalog.current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Para usuários comuns (authenticated), reverter qualquer alteração nos campos sensíveis
  IF NEW.subscription_status IS DISTINCT FROM OLD.subscription_status THEN
    NEW.subscription_status := OLD.subscription_status;
  END IF;
  
  IF NEW.plan_type IS DISTINCT FROM OLD.plan_type THEN
    NEW.plan_type := OLD.plan_type;
  END IF;
  
  IF NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at THEN
    NEW.trial_ends_at := OLD.trial_ends_at;
  END IF;
  
  IF NEW.subscription_ends_at IS DISTINCT FROM OLD.subscription_ends_at THEN
    NEW.subscription_ends_at := OLD.subscription_ends_at;
  END IF;

  RETURN NEW;
END;
$$;

-- 8. Impedir alteração direta de campos comerciais pelo frontend (Subscriptions)
CREATE OR REPLACE FUNCTION public.prevent_subscription_commercial_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  -- 1. Permite alteração se for role interna oficial (postgres, service_role, supabase_admin)
  IF current_role IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- 2. Permite alteração se for via API autenticada por chave service_role (Edge Functions / Cron)
  IF pg_catalog.current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Para usuários comuns (authenticated), reverter qualquer alteração nos campos sensíveis
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.status := OLD.status;
  END IF;
  
  IF NEW.plan_type IS DISTINCT FROM OLD.plan_type THEN
    NEW.plan_type := OLD.plan_type;
  END IF;
  
  IF NEW.current_period_start IS DISTINCT FROM OLD.current_period_start THEN
    NEW.current_period_start := OLD.current_period_start;
  END IF;
  
  IF NEW.current_period_end IS DISTINCT FROM OLD.current_period_end THEN
    NEW.current_period_end := OLD.current_period_end;
  END IF;

  IF NEW.cancel_at_period_end IS DISTINCT FROM OLD.cancel_at_period_end THEN
    NEW.cancel_at_period_end := OLD.cancel_at_period_end;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_prevent_commercial_update ON public.organizations;
DROP TRIGGER IF EXISTS tr_prevent_org_commercial_update ON public.organizations;
CREATE TRIGGER tr_prevent_org_commercial_update
BEFORE UPDATE ON public.organizations
FOR EACH ROW EXECUTE FUNCTION public.prevent_organization_commercial_update();

DROP TRIGGER IF EXISTS tr_prevent_commercial_update_sub ON public.subscriptions;
DROP TRIGGER IF EXISTS tr_prevent_sub_commercial_update ON public.subscriptions;
CREATE TRIGGER tr_prevent_sub_commercial_update
BEFORE UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.prevent_subscription_commercial_update();

-- ============================================================
-- Blindagem de privilégios diretos das tabelas comerciais
-- ============================================================

-- ANON não acessa diretamente organizações nem assinaturas
REVOKE ALL PRIVILEGES ON TABLE public.organizations FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.subscriptions FROM anon;

-- AUTHENTICATED: organizações somente leitura e edição controlada por RLS
REVOKE ALL PRIVILEGES ON TABLE public.organizations FROM authenticated;
GRANT SELECT, UPDATE ON TABLE public.organizations TO authenticated;

-- AUTHENTICATED: assinaturas somente leitura
REVOKE ALL PRIVILEGES ON TABLE public.subscriptions FROM authenticated;
GRANT SELECT ON TABLE public.subscriptions TO authenticated;
