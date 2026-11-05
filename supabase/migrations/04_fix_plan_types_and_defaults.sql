-- ==========================================
-- 04 - FutCRM - Correção Estrutural: Básico x Premium e Assinaturas
-- Data: 2026-08-27
-- ==========================================

-- 1. Trocar DEFAULT de plan_type na tabela organizations
ALTER TABLE public.organizations 
  ALTER COLUMN plan_type SET DEFAULT 'basico';

-- 2. Criar função principal com dois parâmetros (nome e plano)
CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT,
  org_plan TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  -- Autenticação
  IF auth.uid() IS NULL THEN 
    RAISE EXCEPTION 'Não autenticado'; 
  END IF;
  
  -- Validação do nome
  IF org_name IS NULL OR trim(org_name) = '' THEN 
    RAISE EXCEPTION 'Nome da organização inválido'; 
  END IF;
  
  -- Validação do plano (basico ou premium)
  IF org_plan NOT IN ('basico', 'premium') THEN
    RAISE EXCEPTION 'Plano inválido. Use "basico" ou "premium".';
  END IF;

  -- Criar organização com o plano escolhido
  INSERT INTO public.organizations (name, plan_type, subscription_status, trial_ends_at) 
  VALUES (org_name, org_plan, 'trial', now() + interval '7 days') 
  RETURNING id INTO new_org_id;
  
  -- Criar configurações padrão
  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  
  -- Registrar proprietário
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');
  
  -- Criar subscription com o mesmo plano
  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, 
    current_period_start, current_period_end, cancel_at_period_end
  )
  VALUES (new_org_id, org_plan, 'trial', now(), now() + interval '7 days', false);

  RETURN new_org_id;
END;
$$;

-- 3. Recriar função wrapper (compatibilidade com chamadas de 1 parâmetro)
CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.create_organization(org_name, 'basico');
END;
$$;

-- 4. Ajustar Grants para a função de dois parâmetros (TEXT, TEXT)
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) TO authenticated;

-- 5. Ajustar Grants para a função wrapper de um parâmetro (TEXT)
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;
