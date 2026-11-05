-- ==========================================
-- 36 - CRMFUT - Limpeza de Dados Fictícios para Teste de Cadastro
-- ==========================================
-- OBJETIVO: Limpar todas as organizações, clientes, assinaturas e dados fictícios/demo 
-- sem apagar o Super Administrador nem quebrar a estrutura.

-- --------------------------------------------------------------------------------------
-- PASSO 1: AUDITORIA (RODE ESTES SELECTS PRIMEIRO PARA REVISAR O QUE SERÁ APAGADO)
-- --------------------------------------------------------------------------------------

-- 1A. Consultar todas as organizações clientes atuais:
-- (A expectativa é que todas sejam de testes/fictícias).
SELECT id, name, plan_type, subscription_status, created_at 
FROM public.organizations;

-- 1B. Consultar os membros (incluindo possíveis Super Admins)
-- Verifique nesta lista se o seu usuário de Super Admin possui vínculo.
-- (Se possuir, a exclusão da organização NÃO apagará seu usuário do Supabase Auth).
SELECT om.id, om.user_id, au.email, om.role, o.name as org_name
FROM public.organization_members om
LEFT JOIN auth.users au ON om.user_id = au.id
LEFT JOIN public.organizations o ON om.organization_id = o.id;

-- 1C. Consultar assinaturas vinculadas às organizações fictícias
SELECT id, organization_id, plan_type, status 
FROM public.subscriptions;

-- 1D. Consultar alertas gerados
SELECT id, title, type, organization_id
FROM public.platform_alerts;

-- --------------------------------------------------------------------------------------
-- PASSO 2: EXCLUSÃO DE DADOS FICTÍCIOS
-- --------------------------------------------------------------------------------------
-- ATENÇÃO: As linhas abaixo contêm os comandos DELETE. 
-- Descomente as linhas (remova o "-- ") para APAGAR quando tiver certeza.

-- MANTER comentado se ainda estiver na fase de auditoria.
-- APAGAR (Descomentar) para prosseguir com a limpeza.

-- 1. Apagar registros de auditoria, se existirem (para evitar chaves estrangeiras)
-- DELETE FROM public.admin_audit_logs;

-- 2. Apagar alertas gerados pelo sistema
-- DELETE FROM public.platform_alerts;

-- 3. Apagar tickets de suporte
-- DELETE FROM public.support_tickets;

-- 4. Apagar as organizações. 
-- IMPORTANTE: Por causa do 'ON DELETE CASCADE' na tabela de subscriptions e organization_members,
-- a exclusão da organização deverá limpar também as assinaturas, os membros, e as configurações automaticamente.
-- DELETE FROM public.organizations;

-- VERIFICAÇÃO FINAL:
-- Após rodar os comandos de exclusão acima, você deve ter 0 organizações:
-- SELECT count(*) FROM public.organizations;

-- ======================================================================================
-- 🛑 OBSERVAÇÃO SOBRE O AUTH.USERS
-- ======================================================================================
-- A exclusão da organização NÃO deleta as contas na tabela 'auth.users'. 
-- Seu usuário de Super Admin permanecerá ativo e seguro. 
-- Para excluir usuários de teste que ficaram órfãos no 'auth.users', utilize a 
-- interface do painel do Supabase (Authentication > Users) para deletá-los de forma segura, 
-- preservando apenas o seu próprio email de Super Admin.
