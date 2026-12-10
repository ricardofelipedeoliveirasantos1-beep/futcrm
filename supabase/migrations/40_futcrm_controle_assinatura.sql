-- =============================================================================
-- 40 - FutCRM Seven - Controle de Assinatura (PARTE 1 / Banco de Dados)
-- Tabela principal confirmada no projeto: public.organizations
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Colunas de status/trial/pagamento em public.organizations
-- -----------------------------------------------------------------------------

ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS status_assinatura TEXT;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS paid_until TIMESTAMPTZ;

-- Backfill idempotente a partir do modelo legado (subscription_status)
UPDATE public.organizations
   SET status_assinatura = CASE
         WHEN COALESCE(subscription_status, 'trial') = 'active' THEN 'ativo'
         WHEN COALESCE(subscription_status, 'trial') = 'trial'  THEN 'trial'
         ELSE 'bloqueado'
       END
 WHERE status_assinatura IS NULL;

UPDATE public.organizations
   SET trial_ends_at = pg_catalog.now() + interval '7 days'
 WHERE trial_ends_at IS NULL;

ALTER TABLE public.organizations
  ALTER COLUMN status_assinatura SET DEFAULT 'trial',
  ALTER COLUMN status_assinatura SET NOT NULL,
  ALTER COLUMN trial_ends_at SET DEFAULT (pg_catalog.now() + interval '7 days');

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_organizations_status_assinatura') THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT chk_organizations_status_assinatura
      CHECK (status_assinatura IN ('trial', 'ativo', 'bloqueado'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_organizations_status_assinatura
  ON public.organizations (status_assinatura);

-- -----------------------------------------------------------------------------
-- 2. Tabela de liberações manuais de Pix
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.assinatura_pagamentos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  racha_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  dias_adicionados INTEGER NOT NULL CHECK (dias_adicionados > 0),
  valor NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (valor >= 0),
  metodo TEXT NOT NULL DEFAULT 'pix' CHECK (metodo IN ('pix', 'boleto', 'cartao', 'outro')),
  observacao TEXT,
  liberado_por_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX IF NOT EXISTS idx_assinatura_pagamentos_racha_id
  ON public.assinatura_pagamentos (racha_id, created_at DESC);

ALTER TABLE public.assinatura_pagamentos ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.assinatura_pagamentos FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.assinatura_pagamentos TO authenticated;

-- -----------------------------------------------------------------------------
-- 3. Helper de e-mail do Super Admin (via JWT) + funções de acesso
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.platform_admin_emails (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

ALTER TABLE public.platform_admin_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.platform_admin_emails FROM PUBLIC, anon;

-- Insira aqui o e-mail do Super Admin (executar uma vez no SQL Editor):
-- INSERT INTO public.platform_admin_emails (email)
-- VALUES ('SEU_EMAIL_DE_SUPER_ADMIN@exemplo.com')
-- ON CONFLICT (email) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_super_admin_email()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT;
  v_admin BOOLEAN;
  v_fn REGPROCEDURE;
BEGIN
  v_email := lower(COALESCE(auth.jwt() ->> 'email', ''));
  IF v_email = '' THEN
    RETURN FALSE;
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.platform_admin_emails
     WHERE lower(email) = v_email
  ) THEN
    RETURN TRUE;
  END IF;

  -- Compatibilidade: se o projeto já tiver is_platform_admin(), usa como fallback
  v_fn := to_regprocedure('public.is_platform_admin()');
  IF v_fn IS NOT NULL THEN
    EXECUTE 'SELECT public.is_platform_admin()' INTO v_admin;
    RETURN COALESCE(v_admin, FALSE);
  END IF;

  RETURN FALSE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_super_admin_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin_email() TO authenticated;

-- Função central de acesso: trial dentro de 7 dias OU ativo dentro de paid_until
CREATE OR REPLACE FUNCTION public.racha_tem_acesso_ativo(p_racha_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
DECLARE
  v_ok BOOLEAN := FALSE;
BEGIN
  IF p_racha_id IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM public.organizations o
     WHERE o.id = p_racha_id
       AND (
         (o.status_assinatura = 'trial' AND o.trial_ends_at IS NOT NULL AND o.trial_ends_at > pg_catalog.now())
         OR
         (o.status_assinatura = 'ativo' AND o.paid_until IS NOT NULL AND o.paid_until > pg_catalog.now())
       )
  ) INTO v_ok;

  RETURN COALESCE(v_ok, FALSE);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.racha_tem_acesso_ativo(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.racha_tem_acesso_ativo(UUID) TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. RLS das tabelas operacionais: acesso só com assinatura ativa
--    (organizations / organization_members / profiles permanecem legíveis para
--     que o app consiga exibir a tela de assinatura expirada)
-- -----------------------------------------------------------------------------

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename IN (
         'settings', 'players', 'matches', 'match_players',
         'match_player_stats', 'monthly_payments', 'expenses', 'notices'
       )
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;

-- SETTINGS
CREATE POLICY "Acesso ativo - leitura settings"
  ON public.settings FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - edicao settings"
  ON public.settings FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

-- PLAYERS
CREATE POLICY "Acesso ativo - leitura jogadores"
  ON public.players FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - inserir jogadores"
  ON public.players FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - editar jogadores"
  ON public.players FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - excluir jogadores"
  ON public.players FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

-- MATCHES
CREATE POLICY "Acesso ativo - leitura partidas"
  ON public.matches FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - inserir partidas"
  ON public.matches FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - editar partidas"
  ON public.matches FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - excluir partidas"
  ON public.matches FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

-- MATCH_PLAYERS
CREATE POLICY "Acesso ativo - leitura match_players"
  ON public.match_players FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - inserir match_players"
  ON public.match_players FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - editar match_players"
  ON public.match_players FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - excluir match_players"
  ON public.match_players FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

-- MATCH_PLAYER_STATS
CREATE POLICY "Acesso ativo - leitura estatisticas"
  ON public.match_player_stats FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - inserir estatisticas"
  ON public.match_player_stats FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - editar estatisticas"
  ON public.match_player_stats FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "Acesso ativo - excluir estatisticas"
  ON public.match_player_stats FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

-- MONTHLY_PAYMENTS
CREATE POLICY "Acesso ativo - leitura mensalidades"
  ON public.monthly_payments FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - inserir mensalidades"
  ON public.monthly_payments FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "Acesso ativo - editar mensalidades"
  ON public.monthly_payments FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "Acesso ativo - excluir mensalidades"
  ON public.monthly_payments FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

-- EXPENSES
CREATE POLICY "Acesso ativo - leitura despesas"
  ON public.expenses FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - inserir despesas"
  ON public.expenses FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "Acesso ativo - editar despesas"
  ON public.expenses FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "Acesso ativo - excluir despesas"
  ON public.expenses FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

-- NOTICES
CREATE POLICY "Acesso ativo - leitura avisos"
  ON public.notices FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "Acesso ativo - inserir avisos"
  ON public.notices FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

CREATE POLICY "Acesso ativo - editar avisos"
  ON public.notices FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

CREATE POLICY "Acesso ativo - excluir avisos"
  ON public.notices FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

-- RLS da tabela de pagamentos (somente Super Admin)
DROP POLICY IF EXISTS "Super Admin - ler pagamentos" ON public.assinatura_pagamentos;
CREATE POLICY "Super Admin - ler pagamentos"
  ON public.assinatura_pagamentos FOR SELECT TO authenticated
  USING (public.is_super_admin_email());

DROP POLICY IF EXISTS "Super Admin - inserir pagamentos" ON public.assinatura_pagamentos;
CREATE POLICY "Super Admin - inserir pagamentos"
  ON public.assinatura_pagamentos FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin_email());

-- -----------------------------------------------------------------------------
-- 5. RPCs restritas ao e-mail do Super Admin
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.super_admin_listar_rachas()
RETURNS TABLE (
  racha_id UUID,
  nome TEXT,
  status_assinatura TEXT,
  trial_ends_at TIMESTAMPTZ,
  paid_until TIMESTAMPTZ,
  acesso_ativo BOOLEAN,
  criado_em TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_super_admin_email() THEN
    RAISE EXCEPTION 'Acesso negado: somente Super Admin.';
  END IF;

  RETURN QUERY
  SELECT
    o.id,
    o.name,
    o.status_assinatura,
    o.trial_ends_at,
    o.paid_until,
    public.racha_tem_acesso_ativo(o.id),
    o.created_at
  FROM public.organizations o
  ORDER BY o.created_at DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.super_admin_listar_rachas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_listar_rachas() TO authenticated;

CREATE OR REPLACE FUNCTION public.super_admin_liberar_racha(
  p_racha_id UUID,
  p_dias INTEGER,
  p_valor NUMERIC DEFAULT 0,
  p_observacao TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT;
  v_base TIMESTAMPTZ;
BEGIN
  IF NOT public.is_super_admin_email() THEN
    RAISE EXCEPTION 'Acesso negado: somente Super Admin.';
  END IF;

  IF p_racha_id IS NULL OR p_dias IS NULL OR p_dias <= 0 THEN
    RAISE EXCEPTION 'Parâmetros inválidos: informe racha_id e dias > 0.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = p_racha_id) THEN
    RAISE EXCEPTION 'Racha não encontrado.';
  END IF;

  v_email := lower(COALESCE(auth.jwt() ->> 'email', 'super-admin'));
  v_base := GREATEST(
    pg_catalog.now(),
    COALESCE((SELECT paid_until FROM public.organizations WHERE id = p_racha_id), pg_catalog.now())
  );

  UPDATE public.organizations
     SET status_assinatura = 'ativo',
         paid_until = v_base + (p_dias || ' days')::INTERVAL
   WHERE id = p_racha_id;

  INSERT INTO public.assinatura_pagamentos (
    racha_id, dias_adicionados, valor, metodo, observacao, liberado_por_email
  ) VALUES (
    p_racha_id,
    p_dias,
    COALESCE(p_valor, 0),
    'pix',
    p_observacao,
    v_email
  );

  RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.super_admin_liberar_racha(UUID, INTEGER, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_liberar_racha(UUID, INTEGER, NUMERIC, TEXT) TO authenticated;

-- =============================================================================
-- FIM - PARTE 1
-- =============================================================================
