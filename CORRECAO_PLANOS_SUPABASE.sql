-- ==========================================
-- CORRECAO_PLANOS_SUPABASE.sql
-- Correção estrutural: Básico x Premium
-- NÃO EXECUTAR sem autorização
-- Data: 2026-08-26
-- ==========================================


-- ==========================================
-- BLOCO A — VALIDAÇÃO ANTES
-- ==========================================
-- Execute estes SELECTs ANTES de qualquer alteração.
-- Guarde os resultados para comparação posterior.
-- APAGAR do SQL Editor após uso.
-- ==========================================

-- A1. Default atual de plan_type em organizations
SELECT 
  column_default 
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'organizations' 
  AND column_name = 'plan_type';
-- Esperado: 'premium'::text (estado atual)

-- A2. Todas as assinaturas atuais de create_organization
SELECT
  p.oid::regprocedure AS signature,
  pg_get_function_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type,
  CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'SECURITY INVOKER' END AS security_type
FROM pg_proc p
JOIN pg_namespace n
  ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'create_organization'
ORDER BY p.oid;
-- Esperado: 1 resultado com signature: create_organization(text)

-- A3. Distribuição atual de planos
SELECT 
  plan_type,
  COUNT(*) AS quantidade
FROM public.organizations
GROUP BY plan_type
ORDER BY plan_type;

-- A4. Distribuição de subscriptions
SELECT 
  plan_type,
  status,
  COUNT(*) AS quantidade
FROM public.subscriptions
GROUP BY plan_type, status
ORDER BY plan_type, status;

-- A5. Sincronização organizations x subscriptions
SELECT 
  o.id,
  o.name,
  o.plan_type AS org_plan,
  s.plan_type AS sub_plan
FROM public.organizations o
LEFT JOIN public.subscriptions s ON o.id = s.organization_id
WHERE o.plan_type != s.plan_type
   OR (s.plan_type IS NULL AND o.plan_type IS NOT NULL);
-- Esperado: pode haver divergências existentes

-- A6. Total de organizações
SELECT COUNT(*) AS total_organizations FROM public.organizations;

-- A7. Grants atuais de create_organization
SELECT
  grantee,
  privilege_type,
  is_grantable
FROM information_schema.routine_privileges
WHERE routine_name = 'create_organization'
  AND routine_schema = 'public';
-- Esperado: SELECT para authenticated


-- ==========================================
-- BLOCO B — CORREÇÃO ESTRUTURAL
-- ==========================================
-- Este bloco altera apenas a ESTRUTURA.
-- NÃO altera dados existentes.
-- APAGAR do SQL Editor após uso.
-- ==========================================

-- ------------------------------------------
-- B1. Trocar DEFAULT de plan_type
-- ------------------------------------------
-- Motivo: O default 'premium' força TODAS as
-- novas organizações a serem Premium quando
-- o INSERT não especifica o plano.
-- ------------------------------------------
ALTER TABLE public.organizations 
  ALTER COLUMN plan_type SET DEFAULT 'basico';

-- ------------------------------------------
-- B2. Criar função principal (TEXT, TEXT)
-- ------------------------------------------
-- Assinatura: create_organization(org_name TEXT, org_plan TEXT)
-- org_plan NÃO possui DEFAULT.
-- O frontend DEVE sempre informar o plano.
-- ------------------------------------------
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
  
  -- Validação do nome (proteção contra NULL e vazio)
  IF org_name IS NULL OR trim(org_name) = '' THEN 
    RAISE EXCEPTION 'Nome da organização inválido'; 
  END IF;
  
  -- Validação do plano (FAIL CLOSED)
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
  
  -- Criar subscription com o MESMO plano
  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, 
    current_period_start, current_period_end, cancel_at_period_end
  )
  VALUES (new_org_id, org_plan, 'trial', now(), now() + interval '7 days', false);

  RETURN new_org_id;
END;
$$;

-- ------------------------------------------
-- B3. Recriar função wrapper (TEXT)
-- ------------------------------------------
-- Assinatura: create_organization(org_name TEXT)
-- Wrapper de compatibilidade que cria Básico.
-- Chamadas antigas sem plano → criam Básico.
-- ------------------------------------------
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

-- ------------------------------------------
-- B4. Grants da função principal (TEXT, TEXT)
-- ------------------------------------------
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) TO authenticated;

-- ------------------------------------------
-- B5. Grants da função wrapper (TEXT)
-- ------------------------------------------
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;


-- ==========================================
-- BLOCO C — VALIDAÇÃO DEPOIS
-- ==========================================
-- Execute estes SELECTs APÓS o Bloco B.
-- Compare com os resultados do Bloco A.
-- APAGAR do SQL Editor após uso.
-- ==========================================

-- C1. Confirmar novo default
SELECT 
  column_default 
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'organizations' 
  AND column_name = 'plan_type';
-- Esperado: 'basico'::text

-- C2. Confirmar ambas as assinaturas
SELECT
  p.oid::regprocedure AS signature,
  pg_get_function_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type,
  CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'SECURITY INVOKER' END AS security_type
FROM pg_proc p
JOIN pg_namespace n
  ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'create_organization'
ORDER BY p.oid;
-- Esperado: 2 resultados:
--   create_organization(text)           → wrapper
--   create_organization(text, text)     → principal

-- C3. Confirmar que a função de 2 parâmetros NÃO possui DEFAULT
SELECT
  pg_get_function_arguments(p.oid) AS arguments
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'create_organization'
  AND pg_get_function_arguments(p.oid) LIKE '%,%';
-- Esperado: arguments = 'org_name text, org_plan text'
--           (sem DEFAULT no segundo parâmetro)

-- C4. Confirmar grants das duas assinaturas
SELECT
  routine_name,
  routine_signature,
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_name = 'create_organization'
  AND routine_schema = 'public'
ORDER BY routine_name, grantee;
-- Esperado: 4 linhas (2 assinaturas × authenticated)

-- C5. Chamadas de teste (COMENTADAS — não executar agora)
-- O teste real será feito pelo onboarding do aplicativo.
--
-- Teste valor inválido (deve falhar):
-- SELECT create_organization('Teste Invalido', 'invalido');
-- Esperado: ERRO "Plano inválido"
--
-- Teste basico:
-- SELECT create_organization('Teste Basico', 'basico');
-- Verificar: SELECT o.plan_type, s.plan_type FROM organizations o JOIN subscriptions s ON o.id = s.organization_id WHERE o.name = 'Teste Basico';
-- Esperado: basico, basico
--
-- Teste premium:
-- SELECT create_organization('Teste Premium', 'premium');
-- Verificar: SELECT o.plan_type, s.plan_type FROM organizations o JOIN subscriptions s ON o.id = s.organization_id WHERE o.name = 'Teste Premium';
-- Esperado: premium, premium
--
-- Teste wrapper (sem plano):
-- SELECT create_organization('Teste Wrapper');
-- Verificar: SELECT o.plan_type, s.plan_type FROM organizations o JOIN subscriptions s ON o.id = s.organization_id WHERE o.name = 'Teste Wrapper';
-- Esperado: basico, basico


-- ==========================================
-- BLOCO D — ROLLBACK
-- ==========================================
-- NÃO EXECUTAR SE A CORREÇÃO FUNCIONAR.
-- Este bloco é apenas para emergência.
-- Restaura o estado exato anterior à correção.
-- ==========================================

-- D1. Remover a assinatura nova (TEXT, TEXT)
DROP FUNCTION IF EXISTS public.create_organization(TEXT, TEXT);

-- D2. Restaurar a assinatura antiga (TEXT) com definição original
CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN 
    RAISE EXCEPTION 'Não autenticado'; 
  END IF;
  
  IF trim(org_name) = '' THEN 
    RAISE EXCEPTION 'Nome da organização inválido'; 
  END IF;

  INSERT INTO public.organizations (name, plan_type, subscription_status, trial_ends_at) 
  VALUES (org_name, 'premium', 'trial', now() + interval '7 days') 
  RETURNING id INTO new_org_id;
  
  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');
  
  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, 
    current_period_start, current_period_end, cancel_at_period_end
  )
  VALUES (new_org_id, 'premium', 'trial', now(), now() + interval '7 days', false);

  RETURN new_org_id;
END;
$$;

-- D3. Restaurar DEFAULT original
ALTER TABLE public.organizations 
  ALTER COLUMN plan_type SET DEFAULT 'premium';

-- D4. Restaurar grants originais
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;


-- ==========================================
-- REGRAS DE LIMPEZA
-- ==========================================
-- BLOCOS A e C (SELECTs de diagnóstico):
--   → APAGAR do SQL Editor após uso
-- 
-- BLOCO B (correção estrutural):
--   → MANTER no projeto/versionamento
--   → Pode apagar do SQL Editor após execução bem-sucedida
-- 
-- BLOCO D (rollback):
--   → MANTER no projeto/versionamento
--   → Pode apagar do SQL Editor
-- ==========================================

-- ==========================================
-- FIM
-- ==========================================
