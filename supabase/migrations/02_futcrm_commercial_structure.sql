-- ==========================================
-- 02 - FutCRM - Estrutura Comercial Planos e Assinaturas
-- ==========================================

-- 1. Alterar tabela organizations
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS plan_type TEXT NOT NULL DEFAULT 'premium',
  ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'trial',
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_ends_at TIMESTAMPTZ;

-- Adicionar constraints de validação para organizations (se não existirem)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_organizations_plan_type') THEN
    ALTER TABLE public.organizations ADD CONSTRAINT chk_organizations_plan_type CHECK (plan_type IN ('basico', 'premium'));
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_organizations_subscription_status') THEN
    ALTER TABLE public.organizations ADD CONSTRAINT chk_organizations_subscription_status CHECK (subscription_status IN ('trial', 'active', 'past_due', 'canceled', 'expired'));
  END IF;
END $$;

-- Atualizar organizações existentes
UPDATE public.organizations
SET plan_type = 'premium',
    subscription_status = 'trial',
    trial_ends_at = COALESCE(trial_ends_at, now() + interval '7 days')
WHERE trial_ends_at IS NULL;

-- 2. Criar tabela subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider TEXT,
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('basico', 'premium')),
  status TEXT NOT NULL CHECK (status IN ('trial', 'active', 'past_due', 'canceled', 'expired')),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Habilitar RLS em subscriptions
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Remover policy anterior se existir (para idempotência)
DROP POLICY IF EXISTS "Users can view their organization's subscription" ON public.subscriptions;

-- Criar Policy: Apenas leitura para membros da organização
CREATE POLICY "Users can view their organization's subscription" 
ON public.subscriptions
FOR SELECT
TO authenticated
USING (public.is_org_member(organization_id));

-- Inserir assinaturas para organizações já existentes
INSERT INTO public.subscriptions (organization_id, plan_type, status, current_period_start, current_period_end, cancel_at_period_end)
SELECT id, 'premium', 'trial', now(), now() + interval '7 days', false
FROM public.organizations
ON CONFLICT (organization_id) DO NOTHING;

-- 3. Atualizar função create_organization
CREATE OR REPLACE FUNCTION public.create_organization(org_name TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  IF trim(org_name) = '' THEN RAISE EXCEPTION 'Nome da organização inválido'; END IF;

  INSERT INTO public.organizations (name, plan_type, subscription_status, trial_ends_at) 
  VALUES (org_name, 'premium', 'trial', now() + interval '7 days') 
  RETURNING id INTO new_org_id;
  
  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');
  
  INSERT INTO public.subscriptions (organization_id, plan_type, status, current_period_start, current_period_end, cancel_at_period_end)
  VALUES (new_org_id, 'premium', 'trial', now(), now() + interval '7 days', false);

  RETURN new_org_id;
END;
$$;

-- 4. Criar funções auxiliares de assinatura
CREATE OR REPLACE FUNCTION public.is_subscription_active(check_org_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
  v_trial_ends TIMESTAMPTZ;
  v_sub_ends TIMESTAMPTZ;
BEGIN
  SELECT subscription_status, trial_ends_at, subscription_ends_at
  INTO v_status, v_trial_ends, v_sub_ends
  FROM public.organizations
  WHERE id = check_org_id;

  IF v_status = 'trial' AND v_trial_ends > now() THEN
    RETURN true;
  END IF;

  IF v_status = 'active' AND (v_sub_ends IS NULL OR v_sub_ends > now()) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.has_premium_access(check_org_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan TEXT;
BEGIN
  SELECT plan_type INTO v_plan
  FROM public.organizations
  WHERE id = check_org_id;

  IF v_plan = 'premium' AND public.is_subscription_active(check_org_id) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Ajustar Grants para segurança
REVOKE EXECUTE ON FUNCTION public.is_subscription_active(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_subscription_active(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_subscription_active(UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.has_premium_access(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_premium_access(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_premium_access(UUID) TO authenticated;
