-- ============================================================
-- 31D - CRMFUT - Auditoria Final de Privilégios Comerciais
-- SOMENTE LEITURA
-- ============================================================

-- 1. Resumo dos privilégios de anon/authenticated
SELECT
    grantee,
    table_name,
    string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privilegios
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('organizations', 'subscriptions')
  AND grantee IN ('anon', 'authenticated')
GROUP BY grantee, table_name
ORDER BY table_name, grantee;


-- 2. Policies atuais
SELECT
    tablename,
    policyname,
    roles,
    cmd,
    qual,
    with_check
FROM pg_catalog.pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('organizations', 'subscriptions')
ORDER BY tablename, policyname;
