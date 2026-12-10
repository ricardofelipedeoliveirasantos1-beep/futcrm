-- =============================================================================
-- 44 - FutCRM - Painel Master (/master), Configurações Globais PIX (saas_config)
--      e Controle Automático de Trial / Expiração / Bloqueio
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tabela de Configurações Globais do SaaS (public.saas_config)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.saas_config (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  chave_pix TEXT NOT NULL DEFAULT 'ricardofelipedeoliveirasantos1@gmail.com',
  tipo_chave_pix TEXT NOT NULL DEFAULT 'email' CHECK (tipo_chave_pix IN ('email', 'cpf', 'cnpj', 'telefone', 'aleatoria')),
  nome_recebedor TEXT NOT NULL DEFAULT '',
  whatsapp_suporte TEXT NOT NULL DEFAULT '',
  valor_mensal NUMERIC(10, 2) NOT NULL DEFAULT 49.99 CHECK (valor_mensal >= 0),
  dias_trial INTEGER NOT NULL DEFAULT 7 CHECK (dias_trial > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  updated_by TEXT
);

ALTER TABLE public.saas_config ADD COLUMN IF NOT EXISTS nome_recebedor TEXT NOT NULL DEFAULT '';

INSERT INTO public.saas_config (id, chave_pix, tipo_chave_pix, nome_recebedor, whatsapp_suporte, valor_mensal, dias_trial)
VALUES (1, 'ricardofelipedeoliveirasantos1@gmail.com', 'email', '', '', 49.99, 7)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.saas_config ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.saas_config FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON public.saas_config TO authenticated;

DROP POLICY IF EXISTS "Usuarios autenticados leem saas_config" ON public.saas_config;
CREATE POLICY "Usuarios autenticados leem saas_config"
  ON public.saas_config FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Super Admin atualiza saas_config" ON public.saas_config;
CREATE POLICY "Super Admin atualiza saas_config"
  ON public.saas_config FOR UPDATE TO authenticated
  USING (public.is_super_admin_email())
  WITH CHECK (public.is_super_admin_email());

DROP POLICY IF EXISTS "Super Admin insere saas_config" ON public.saas_config;
CREATE POLICY "Super Admin insere saas_config"
  ON public.saas_config FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin_email());

-- -----------------------------------------------------------------------------
-- 2. Campos complementares em public.organizations (expira_em, plano_tipo)
-- -----------------------------------------------------------------------------

ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS expira_em TIMESTAMPTZ;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS plano_tipo TEXT DEFAULT 'premium';

-- Atualiza constraint de status_assinatura para suportar 'expirado'
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_organizations_status_assinatura') THEN
    ALTER TABLE public.organizations DROP CONSTRAINT chk_organizations_status_assinatura;
  END IF;
  ALTER TABLE public.organizations
    ADD CONSTRAINT chk_organizations_status_assinatura
    CHECK (status_assinatura IN ('trial', 'ativo', 'bloqueado', 'expirado'));
END $$;

-- Backfill seguro de expira_em e plano_tipo
UPDATE public.organizations
   SET expira_em = CASE
         WHEN status_assinatura = 'ativo' THEN COALESCE(paid_until, subscription_ends_at, trial_ends_at)
         ELSE COALESCE(trial_ends_at, paid_until, pg_catalog.now() + interval '7 days')
       END
 WHERE expira_em IS NULL;

UPDATE public.organizations
   SET plano_tipo = COALESCE(plan_type, 'premium')
 WHERE plano_tipo IS NULL;

-- Trigger para novos rachas receberem automaticamente trial com dias_trial da saas_config
CREATE OR REPLACE FUNCTION public.fn_organizations_init_trial()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_dias_trial INTEGER := 7;
BEGIN
  SELECT COALESCE(dias_trial, 7) INTO v_dias_trial FROM public.saas_config WHERE id = 1;

  IF NEW.status_assinatura IS NULL THEN
    NEW.status_assinatura := 'trial';
  END IF;

  IF NEW.trial_ends_at IS NULL THEN
    NEW.trial_ends_at := pg_catalog.now() + (v_dias_trial || ' days')::INTERVAL;
  END IF;

  IF NEW.expira_em IS NULL THEN
    NEW.expira_em := COALESCE(NEW.paid_until, NEW.trial_ends_at);
  END IF;

  IF NEW.plano_tipo IS NULL THEN
    NEW.plano_tipo := COALESCE(NEW.plan_type, 'premium');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_organizations_init_trial ON public.organizations;
CREATE TRIGGER trg_organizations_init_trial
  BEFORE INSERT ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_organizations_init_trial();

-- -----------------------------------------------------------------------------
-- 3. RPCs atualizadas para o Painel Master (/master)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.super_admin_listar_rachas_v2()
RETURNS TABLE (
  racha_id UUID,
  nome TEXT,
  game_format TEXT,
  status_assinatura TEXT,
  trial_ends_at TIMESTAMPTZ,
  paid_until TIMESTAMPTZ,
  expira_em TIMESTAMPTZ,
  plano_tipo TEXT,
  acesso_ativo BOOLEAN,
  criado_em TIMESTAMPTZ,
  owner_name TEXT,
  owner_email TEXT,
  owner_phone TEXT,
  player_count INTEGER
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
    o.id AS racha_id,
    o.name AS nome,
    COALESCE(o.game_format, 'Fut7') AS game_format,
    o.status_assinatura,
    o.trial_ends_at,
    o.paid_until,
    COALESCE(
      o.expira_em,
      CASE WHEN o.status_assinatura = 'ativo' THEN o.paid_until ELSE o.trial_ends_at END
    ) AS expira_em,
    COALESCE(o.plano_tipo, o.plan_type, 'premium') AS plano_tipo,
    public.racha_tem_acesso_ativo(o.id) AS acesso_ativo,
    o.created_at AS criado_em,
    owner_info.full_name AS owner_name,
    owner_info.email AS owner_email,
    owner_info.phone AS owner_phone,
    COALESCE(player_stats.cnt, 0)::INTEGER AS player_count
  FROM public.organizations o
  LEFT JOIN LATERAL (
    SELECT
      COALESCE(p.full_name, u.raw_user_meta_data ->> 'full_name') AS full_name,
      u.email::TEXT AS email,
      COALESCE(u.phone, u.raw_user_meta_data ->> 'phone_e164')::TEXT AS phone
    FROM public.organization_members om
    LEFT JOIN public.profiles p ON p.id = om.user_id
    LEFT JOIN auth.users u ON u.id = om.user_id
    WHERE om.organization_id = o.id
      AND om.role IN ('proprietario', 'administrador')
    ORDER BY CASE WHEN om.role = 'proprietario' THEN 0 ELSE 1 END
    LIMIT 1
  ) owner_info ON TRUE
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::INTEGER AS cnt
    FROM public.players pl
    WHERE pl.organization_id = o.id
  ) player_stats ON TRUE
  ORDER BY o.created_at DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.super_admin_listar_rachas_v2() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_listar_rachas_v2() TO authenticated;

-- Atualiza super_admin_liberar_racha para sincronizar expira_em e subscription_ends_at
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
  v_next_exp TIMESTAMPTZ;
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
  v_next_exp := v_base + (p_dias || ' days')::INTERVAL;

  UPDATE public.organizations
     SET status_assinatura = 'ativo',
         subscription_status = 'active',
         plan_type = 'premium',
         plano_tipo = 'premium',
         paid_until = v_next_exp,
         subscription_ends_at = v_next_exp,
         expira_em = v_next_exp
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

-- RPC dedicada para bloquear racha imediatamente
CREATE OR REPLACE FUNCTION public.super_admin_bloquear_racha(p_racha_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ := pg_catalog.now();
BEGIN
  IF NOT public.is_super_admin_email() THEN
    RAISE EXCEPTION 'Acesso negado: somente Super Admin.';
  END IF;

  UPDATE public.organizations
     SET status_assinatura = 'bloqueado',
         subscription_status = 'expired',
         paid_until = v_now,
         trial_ends_at = v_now,
         expira_em = v_now
   WHERE id = p_racha_id;

  RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.super_admin_bloquear_racha(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_bloquear_racha(UUID) TO authenticated;

-- RPC dedicada para estender trial / cortesia (+7 dias)
CREATE OR REPLACE FUNCTION public.super_admin_estender_trial(
  p_racha_id UUID,
  p_dias INTEGER DEFAULT 7,
  p_observacao TEXT DEFAULT 'Cortesia +7 dias via Painel Master'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT;
  v_base TIMESTAMPTZ;
  v_next_exp TIMESTAMPTZ;
BEGIN
  IF NOT public.is_super_admin_email() THEN
    RAISE EXCEPTION 'Acesso negado: somente Super Admin.';
  END IF;

  IF p_racha_id IS NULL OR p_dias IS NULL OR p_dias <= 0 THEN
    RAISE EXCEPTION 'Parâmetros inválidos.';
  END IF;

  v_email := lower(COALESCE(auth.jwt() ->> 'email', 'super-admin'));
  v_base := GREATEST(
    pg_catalog.now(),
    COALESCE((SELECT trial_ends_at FROM public.organizations WHERE id = p_racha_id), pg_catalog.now())
  );
  v_next_exp := v_base + (p_dias || ' days')::INTERVAL;

  UPDATE public.organizations
     SET status_assinatura = 'trial',
         subscription_status = 'trial',
         trial_ends_at = v_next_exp,
         expira_em = v_next_exp
   WHERE id = p_racha_id;

  INSERT INTO public.assinatura_pagamentos (
    racha_id, dias_adicionados, valor, metodo, observacao, liberado_por_email
  ) VALUES (
    p_racha_id,
    p_dias,
    0,
    'outro',
    p_observacao,
    v_email
  );

  RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.super_admin_estender_trial(UUID, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_estender_trial(UUID, INTEGER, TEXT) TO authenticated;
