-- ==========================================
-- AUDITORIA_PLANOS_SUPABASE.sql
-- Script SOMENTE LEITURA para diagnóstico
-- NÃO executar comandos destrutivos
-- Data: 2026-08-26
-- ==========================================

-- ==========================================
-- 1. DESCOBRIR A RPC is_platform_admin
-- ==========================================
-- Verificar se a função existe no schema público
SELECT 
  n.nspname AS schema,
  p.proname AS function_name,
  pg_catalog.pg_get_function_result(p.oid) AS return_type,
  pg_catalog.pg_get_function_arguments(p.oid) AS arguments,
  CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'SECURITY INVOKER' END AS security_type,
  pg_catalog.pg_get_userbyid(p.proowner) AS owner
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname = 'is_platform_admin'
ORDER BY n.nspname, p.proname;

-- ==========================================
-- 2. DEFINIÇÃO COMPLETA DA FUNÇÃO
-- ==========================================
--Obter o corpo da função is_platform_admin
SELECT pg_get_functiondef(oid) AS function_definition
FROM pg_proc
WHERE proname = 'is_platform_admin';

-- ==========================================
-- 3. GRANTS DA FUNÇÃO is_platform_admin
-- ==========================================
SELECT 
  grantee,
  privilege_type,
  is_grantable
FROM information_schema.routine_privileges
WHERE routine_name = 'is_platform_admin'
  AND routine_schema = 'public';

-- ==========================================
-- 4. DESCOBRIR COLUNAS DE PLANO
-- ==========================================
-- Verificar estrutura da tabela organizations
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'organizations'
  AND column_name IN ('plan_type', 'subscription_status', 'trial_ends_at', 'subscription_ends_at')
ORDER BY ordinal_position;

-- ==========================================
-- 5. DESCOBRIR COLUNAS DE TRIAL/ASSINATURA
-- ==========================================
-- Verificar estrutura da tabela subscriptions
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'subscriptions'
ORDER BY ordinal_position;

-- ==========================================
-- 6. CONSTRAINTS DE PLAN_TYPE
-- ==========================================
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conname LIKE '%plan_type%'
   OR conname LIKE '%subscription_status%'
ORDER BY conname;

-- ==========================================
-- 7. DEFAULTS DE PLAN_TYPE
-- ==========================================
SELECT 
  c.relname AS table_name,
  a.attname AS column_name,
  pg_get_expr(ad.adbin, ad.adrelid) AS default_value
FROM pg_attrdef ad
JOIN pg_class c ON ad.adrelid = c.oid
JOIN pg_attribute a ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE n.nspname = 'public'
  AND a.attname = 'plan_type';

-- ==========================================
-- 8. TRIGGERS DAS TABELAS RELACIONADAS
-- ==========================================
-- Verificar triggers na tabela organizations
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_name IN ('organizations', 'subscriptions')
ORDER BY event_object_name, trigger_name;

-- ==========================================
-- 9. FUNÇÕES DE TRIGGER RELACIONADAS
-- ==========================================
SELECT 
  n.nspname AS schema,
  p.proname AS function_name,
  pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname IN (
  'handle_new_user',
  'prevent_cross_tenant_update',
  'is_subscription_active',
  'has_premium_access',
  'create_organization'
)
ORDER BY p.proname;

-- ==========================================
-- 10. POLÍTICAS RLS RELEVANTES
-- ==========================================
-- Políticas na tabela organizations
SELECT 
  polname AS policy_name,
  polcmd AS command,
  polroles AS roles,
  pg_get_expr(polqual, polrelid) AS using_expression,
  pg_get_expr(polwithcheck, polrelid) AS with_check_expression
FROM pg_policy
WHERE polrelid = 'organizations'::regclass;

-- Políticas na tabela subscriptions
SELECT 
  polname AS policy_name,
  polcmd AS command,
  polroles AS roles,
  pg_get_expr(polqual, polrelid) AS using_expression,
  pg_get_expr(polwithcheck, polrelid) AS with_check_expression
FROM pg_policy
WHERE polrelid = 'subscriptions'::regclass;

-- ==========================================
-- 11. DISTRIBUIÇÃO AGREGADA DE PLANOS
-- ==========================================
-- Contagem de organizações por plan_type
SELECT 
  plan_type,
  subscription_status,
  COUNT(*) AS quantidade
FROM public.organizations
GROUP BY plan_type, subscription_status
ORDER BY plan_type, subscription_status;

-- ==========================================
-- 12. TOTAL DE ORGANIZAÇÕES
-- ==========================================
SELECT COUNT(*) AS total_organizations FROM public.organizations;

-- ==========================================
-- 13. ORGANIZAÇÕES COM PLAN_TYPE INCONSISTENTE
-- ==========================================
-- Organizações onde organizations.plan_type difere de subscriptions.plan_type
SELECT 
  o.id AS organization_id,
  o.name AS organization_name,
  o.plan_type AS org_plan_type,
  s.plan_type AS sub_plan_type,
  o.subscription_status,
  s.status AS sub_status
FROM public.organizations o
LEFT JOIN public.subscriptions s ON o.id = s.organization_id
WHERE o.plan_type != s.plan_type
   OR (s.plan_type IS NULL AND o.plan_type IS NOT NULL);

-- ==========================================
-- 14. VERIFICAR SCHEMA crmfut_internal
-- ==========================================
-- Verificar se o schema crmfut_internal existe
SELECT schema_name 
FROM information_schema.schemata 
WHERE schema_name = 'crmfut_internal';

-- Verificar tabelas no schema crmfut_internal
SELECT 
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'crmfut_internal'
ORDER BY table_name;

-- Verificar se a tabela platform_admins existe
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'crmfut_internal'
  AND table_name = 'platform_admins'
ORDER BY ordinal_position;

-- ==========================================
-- 15. CONTEÚDO DA TABELA platform_admins
-- ==========================================
-- ATENÇÃO: Esta query retorna dados sensíveis (UUIDs de usuários)
-- Execute apenas para diagnóstico
-- SELECT user_id, active, created_at 
-- FROM crmfut_internal.platform_admins;

-- ==========================================
-- 16. VERIFICAR SE EXISTEis_platform_admin COMO RPC
-- ==========================================
-- Verificar todas as funções públicas que podem ser chamadas via RPC
SELECT 
  p.proname AS function_name,
  pg_get_function_result(p.oid) AS return_type,
  CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'SECURITY INVOKER' END AS security_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
ORDER BY p.proname;

-- ==========================================
-- 17. VERIFICAR TABELA subscriptions
-- ==========================================
-- Contagem de subscriptions por status
SELECT 
  plan_type,
  status,
  COUNT(*) AS quantidade
FROM public.subscriptions
GROUP BY plan_type, status
ORDER BY plan_type, status;

-- ==========================================
-- 18. ORGANIZAÇÕES SEM SUBSCRIPTION
-- ==========================================
SELECT 
  o.id,
  o.name,
  o.plan_type,
  o.subscription_status
FROM public.organizations o
LEFT JOIN public.subscriptions s ON o.id = s.organization_id
WHERE s.id IS NULL;

-- ==========================================
-- 19. VERIFICAR TODAS AS FUNÇÕES PÚBLICAS
-- ==========================================
-- Listar todas as funções que podem ser chamadas via RPC
SELECT 
  p.proname AS function_name,
  pg_get_function_result(p.oid) AS return_type,
  CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'SECURITY INVOKER' END AS security_type,
  pg_get_function_arguments(p.oid) AS arguments
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
ORDER BY p.proname;

-- ==========================================
-- 20. VERIFICAR SE UPDATE DO ONBOARDING FUNCIONA
-- ==========================================
-- Verificar se organizations permite UPDATE via RLS para o proprietário
SELECT 
  polname AS policy_name,
  polcmd AS command,
  pg_get_expr(polqual, polrelid) AS using_expression,
  pg_get_expr(polwithcheck, polrelid) AS with_check_expression
FROM pg_policy
WHERE polrelid = 'organizations'::regclass
  AND polcmd = 'U'; -- UPDATE

-- ==========================================
-- FIM DA AUDITORIA
-- ==========================================
