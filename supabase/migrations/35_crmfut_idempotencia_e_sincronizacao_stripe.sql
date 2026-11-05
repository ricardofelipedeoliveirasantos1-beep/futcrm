BEGIN;

-- ==========================================
-- 35 - CRMFUT - Idempotência e Sincronização Stripe
-- ==========================================

-- 1. Criar tabela stripe_events para idempotência
CREATE TABLE IF NOT EXISTS public.stripe_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  provider_subscription_id TEXT,
  stripe_created_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Blindagem de acesso à stripe_events
ALTER TABLE public.stripe_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.stripe_events FROM PUBLIC;
REVOKE ALL PRIVILEGES ON TABLE public.stripe_events FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.stripe_events FROM authenticated;

-- 2. Adicionar campos provider_status e controle de concorrência em subscriptions
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS provider_status TEXT,
  ADD COLUMN IF NOT EXISTS checkout_lock_token TEXT,
  ADD COLUMN IF NOT EXISTS checkout_lock_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS pending_checkout_session_id TEXT;

-- 3. Pré-check e Índice UNIQUE para provider_subscription_id
DO $$
DECLARE
  v_duplicate_count INT;
BEGIN
  SELECT COUNT(*) INTO v_duplicate_count
  FROM (
    SELECT provider_subscription_id
    FROM public.subscriptions
    WHERE provider_subscription_id IS NOT NULL
    GROUP BY provider_subscription_id
    HAVING COUNT(*) > 1
  ) subq;

  IF v_duplicate_count > 0 THEN
    RAISE EXCEPTION 'Existem assinaturas com provider_subscription_id duplicados. Limpe os dados históricos antes de criar o índice.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_provider_subscription_id
ON public.subscriptions(provider_subscription_id)
WHERE provider_subscription_id IS NOT NULL;

-- 4. Função auxiliar de conversão de status Stripe -> CRMFUT
CREATE OR REPLACE FUNCTION public.map_stripe_status_to_crmfut(p_stripe_status TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  RETURN CASE p_stripe_status
    WHEN 'active' THEN 'active'
    WHEN 'trialing' THEN 'active'
    WHEN 'past_due' THEN 'past_due'
    WHEN 'canceled' THEN 'canceled'
    WHEN 'unpaid' THEN 'expired'
    WHEN 'incomplete' THEN 'expired'
    WHEN 'incomplete_expired' THEN 'expired'
    WHEN 'paused' THEN 'expired'
    ELSE 'expired'
  END;
END;
$$;

-- Blindagem da função auxiliar
REVOKE ALL ON FUNCTION public.map_stripe_status_to_crmfut(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.map_stripe_status_to_crmfut(TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.map_stripe_status_to_crmfut(TEXT) FROM authenticated;

-- 5. RPC Atômica de Lock de Checkout (CRMFUT Checkout lock = 35 minutos)
CREATE OR REPLACE FUNCTION public.acquire_stripe_checkout_lock(
  p_organization_id UUID,
  p_requested_lock_token TEXT
)
RETURNS TABLE (
  lock_token TEXT,
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  pending_checkout_session_id TEXT,
  provider_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sub RECORD;
BEGIN
  UPDATE public.subscriptions
  SET
    checkout_lock_token = CASE
      WHEN checkout_lock_token IS NULL OR checkout_lock_expires_at < now() THEN p_requested_lock_token
      ELSE checkout_lock_token
    END,
    checkout_lock_expires_at = CASE
      WHEN checkout_lock_token IS NULL OR checkout_lock_expires_at < now() THEN now() + INTERVAL '35 minutes'
      ELSE checkout_lock_expires_at
    END
  WHERE organization_id = p_organization_id
  RETURNING 
    checkout_lock_token, 
    public.subscriptions.provider_customer_id, 
    public.subscriptions.provider_subscription_id, 
    public.subscriptions.pending_checkout_session_id,
    public.subscriptions.provider_status
  INTO v_sub;

  IF v_sub IS NULL THEN
    RAISE EXCEPTION 'Subscription não encontrada para organization_id %', p_organization_id;
  END IF;

  RETURN QUERY SELECT 
    v_sub.checkout_lock_token, 
    v_sub.provider_customer_id, 
    v_sub.provider_subscription_id, 
    v_sub.pending_checkout_session_id,
    v_sub.provider_status;
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_stripe_checkout_lock(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.acquire_stripe_checkout_lock(UUID, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.acquire_stripe_checkout_lock(UUID, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_stripe_checkout_lock(UUID, TEXT) TO service_role;

-- 6. RPC Atômica para Salvar Sessão do Checkout
CREATE OR REPLACE FUNCTION public.save_stripe_checkout_session(
  p_organization_id UUID,
  p_checkout_lock_token TEXT,
  p_provider_customer_id TEXT,
  p_pending_checkout_session_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_updated_id UUID;
BEGIN
  UPDATE public.subscriptions
  SET
    provider = 'stripe',
    provider_customer_id = COALESCE(provider_customer_id, p_provider_customer_id),
    pending_checkout_session_id = p_pending_checkout_session_id
  WHERE organization_id = p_organization_id
    AND checkout_lock_token = p_checkout_lock_token
    AND checkout_lock_expires_at >= now()
  RETURNING organization_id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RAISE EXCEPTION 'Não foi possível salvar a sessão (lock expirado ou token inválido) para organization_id %', p_organization_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.save_stripe_checkout_session(UUID, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_stripe_checkout_session(UUID, TEXT, TEXT, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.save_stripe_checkout_session(UUID, TEXT, TEXT, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.save_stripe_checkout_session(UUID, TEXT, TEXT, TEXT) TO service_role;

-- 7. Função auxiliar de limpeza explícita de lock
CREATE OR REPLACE FUNCTION public.release_stripe_checkout_lock(
  p_organization_id UUID,
  p_checkout_lock_token TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_updated_id UUID;
BEGIN
  UPDATE public.subscriptions
  SET
    checkout_lock_token = NULL,
    checkout_lock_expires_at = NULL,
    pending_checkout_session_id = NULL
  WHERE organization_id = p_organization_id
    AND checkout_lock_token = p_checkout_lock_token
  RETURNING organization_id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RAISE EXCEPTION 'Não foi possível liberar o lock (token inválido ou já limpo)';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.release_stripe_checkout_lock(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.release_stripe_checkout_lock(UUID, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.release_stripe_checkout_lock(UUID, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.release_stripe_checkout_lock(UUID, TEXT) TO service_role;

-- 8. RPC Atômica de Processamento
CREATE OR REPLACE FUNCTION public.process_stripe_subscription_event(
  p_event_id TEXT,
  p_event_type TEXT,
  p_organization_id UUID,
  p_provider_customer_id TEXT,
  p_provider_subscription_id TEXT,
  p_provider_status TEXT,
  p_current_period_start TIMESTAMPTZ,
  p_current_period_end TIMESTAMPTZ,
  p_cancel_at_period_end BOOLEAN,
  p_stripe_created_at TIMESTAMPTZ,
  p_checkout_session_id TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_internal_status TEXT;
  v_inserted_event_id TEXT;
  v_subscription_org_id UUID;
  v_updated_org_id UUID;
  v_current_sub_id TEXT;
  v_pending_session_id TEXT;
BEGIN
  -- A. Validação de parâmetros
  IF p_event_id IS NULL OR p_event_id = '' THEN
    RAISE EXCEPTION 'Parâmetro p_event_id é obrigatório';
  END IF;
  
  IF p_event_type IS NULL OR pg_catalog.btrim(p_event_type) = '' THEN
    RAISE EXCEPTION 'Parâmetro p_event_type é obrigatório';
  END IF;

  IF p_event_type NOT IN (
    'checkout.session.completed',
    'customer.subscription.created',
    'customer.subscription.updated',
    'customer.subscription.deleted',
    'invoice.paid',
    'invoice.payment_failed'
  ) THEN
    RAISE EXCEPTION 'Tipo de evento Stripe não permitido: %', p_event_type;
  END IF;

  IF p_organization_id IS NULL THEN
    RAISE EXCEPTION 'Parâmetro p_organization_id é obrigatório';
  END IF;

  IF p_provider_subscription_id IS NULL OR p_provider_subscription_id = '' THEN
    RAISE EXCEPTION 'Parâmetro p_provider_subscription_id é obrigatório';
  END IF;

  IF p_provider_status IS NULL OR p_provider_status = '' THEN
    RAISE EXCEPTION 'Parâmetro p_provider_status é obrigatório';
  END IF;

  -- B. SELECT FOR UPDATE na subscription para proteger contra concorrência e capturar o ID atual
  SELECT provider_subscription_id, pending_checkout_session_id
  INTO v_current_sub_id, v_pending_session_id
  FROM public.subscriptions
  WHERE organization_id = p_organization_id
  FOR UPDATE;

  -- C. Regra de Vínculo (Stale protection)
  IF v_current_sub_id IS NOT NULL AND v_current_sub_id <> p_provider_subscription_id THEN
    -- A assinatura atual é diferente do evento
    IF p_event_type = 'checkout.session.completed' AND p_checkout_session_id IS NOT NULL AND p_checkout_session_id = v_pending_session_id THEN
      -- Prova de que este checkout é autorizado para substituir a assinatura
      -- Continua o processo de update vinculando a nova
    ELSE
      -- É um evento atrasado (stale) de uma assinatura antiga
      INSERT INTO public.stripe_events (
        event_id, event_type, organization_id, provider_subscription_id, stripe_created_at
      ) VALUES (
        p_event_id, p_event_type, p_organization_id, p_provider_subscription_id, p_stripe_created_at
      ) ON CONFLICT (event_id) DO NOTHING;
      RETURN 'stale_subscription';
    END IF;
  END IF;

  -- D. Tentar inserir evento para garantir idempotência sem exception handle oculto
  INSERT INTO public.stripe_events (
    event_id, event_type, organization_id, provider_subscription_id, stripe_created_at
  ) VALUES (
    p_event_id, p_event_type, p_organization_id, p_provider_subscription_id, p_stripe_created_at
  )
  ON CONFLICT (event_id) DO NOTHING
  RETURNING event_id INTO v_inserted_event_id;

  IF v_inserted_event_id IS NULL THEN
    RETURN 'duplicate';
  END IF;

  -- E. Mapear status interno
  v_internal_status := public.map_stripe_status_to_crmfut(p_provider_status);

  -- F. Atualizar Subscriptions e Limpar Lock (FAIL-CLOSED)
  UPDATE public.subscriptions
  SET
    provider = 'stripe',
    provider_customer_id = p_provider_customer_id,
    provider_subscription_id = p_provider_subscription_id,
    provider_status = p_provider_status,
    plan_type = 'premium',
    status = v_internal_status,
    current_period_start = p_current_period_start,
    current_period_end = p_current_period_end,
    cancel_at_period_end = p_cancel_at_period_end,
    updated_at = CURRENT_TIMESTAMP,
    checkout_lock_token = NULL,
    checkout_lock_expires_at = NULL,
    pending_checkout_session_id = NULL
  WHERE organization_id = p_organization_id
  RETURNING organization_id INTO v_subscription_org_id;

  IF v_subscription_org_id IS NULL THEN
    RAISE EXCEPTION 'Subscription não encontrada para organization_id %', p_organization_id;
  END IF;

  -- G. Atualizar Organizations (FAIL-CLOSED)
  UPDATE public.organizations
  SET
    plan_type = 'premium',
    subscription_status = v_internal_status,
    subscription_ends_at = p_current_period_end,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = p_organization_id
  RETURNING id INTO v_updated_org_id;

  IF v_updated_org_id IS NULL THEN
    RAISE EXCEPTION 'Organization não encontrada para o id %', p_organization_id;
  END IF;

  RETURN 'processed';
END;
$$;

-- Blindagem da RPC
REVOKE ALL ON FUNCTION public.process_stripe_subscription_event(TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TIMESTAMPTZ, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.process_stripe_subscription_event(TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TIMESTAMPTZ, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.process_stripe_subscription_event(TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TIMESTAMPTZ, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.process_stripe_subscription_event(TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, BOOLEAN, TIMESTAMPTZ, TEXT) TO service_role;

COMMIT;
