-- =============================================================================
-- 43 - FutCRM Seven - Modalidade Unica e Permanente por Racha
-- =============================================================================
-- OBJETIVO:
--   1. Garantir que cada organizacao tenha UMA unica modalidade (Fut5/Fut7/Fut11).
--   2. Tornar a modalidade obrigatoria na criacao e IMUTAVEL depois de gravada.
--   3. Blindar a regra no banco (constraint + triggers), nao apenas na interface.
--   4. Preservar 100% dos dados historicos existentes (sem apagar/alterar dados).
--
-- ESTRATEGIA DE MIGRACAO DOS RACHAS EXISTENTES:
--   - A coluna organizations.game_format foi criada na migration 37 com default
--     'Fut7' e backfill deterministico de todas as organizacoes para FUT7.
--   - Portanto os rachas legados ja possuem uma modalidade valida e NAO sao
--     reatribuidos aqui. O backfill abaixo trata apenas eventuais NULL/'' que
--     possam existir, usando a modalidade da propria organizacao ou, na falta
--     dela, o padrao historico documentado FUT7. Nada e atribuido ao acaso.
--
-- Valores controlados no banco: 'Fut5', 'Fut7', 'Fut11'
-- (exibidos na interface como FUT5, FUT7 e FUT11).
--
-- Idempotente. Aplicar no SQL Editor do Supabase antes de publicar o frontend.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. ORGANIZATIONS: coluna obrigatoria e constraint de valores controlados
-- -----------------------------------------------------------------------------

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS game_format TEXT;

-- Backfill deterministico (seguro/idempotente) para legados sem valor.
-- Nao sobrescreve modalidades ja definidas.
UPDATE public.organizations
   SET game_format = 'Fut7'
 WHERE game_format IS NULL OR pg_catalog.btrim(game_format) = '';

-- Garante obrigatoriedade e remove o default para forcar escolha explicita
-- em toda nova organizacao (a RPC create_organization passa o valor).
ALTER TABLE public.organizations
  ALTER COLUMN game_format SET NOT NULL,
  ALTER COLUMN game_format DROP DEFAULT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_organizations_game_format'
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT chk_organizations_game_format
      CHECK (game_format IN ('Fut5', 'Fut7', 'Fut11'));
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. TRIGGER: modalidade da organizacao e imutavel
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prevent_organization_game_format_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.game_format IS DISTINCT FROM OLD.game_format THEN
    RAISE EXCEPTION 'A modalidade do racha e permanente e nao pode ser alterada.'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_organizations_game_format_immutable ON public.organizations;
CREATE TRIGGER trg_organizations_game_format_immutable
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_organization_game_format_change();

-- -----------------------------------------------------------------------------
-- 3. PLAYERS: modalidade do jogador acompanha a organizacao
-- -----------------------------------------------------------------------------

-- Backfill consistente de eventuais NULL historicamente remanescentes.
UPDATE public.players p
   SET game_format = o.game_format
  FROM public.organizations o
 WHERE p.organization_id = o.id
   AND (p.game_format IS NULL OR pg_catalog.btrim(p.game_format) = '');

ALTER TABLE public.players
  ALTER COLUMN game_format SET NOT NULL;

CREATE OR REPLACE FUNCTION public.enforce_player_game_format()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org_format TEXT;
BEGIN
  SELECT o.game_format INTO v_org_format
    FROM public.organizations o
   WHERE o.id = NEW.organization_id;

  IF v_org_format IS NULL THEN
    RAISE EXCEPTION 'Organizacao sem modalidade definida.' USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- A modalidade do jogador e sempre a modalidade do racha.
    NEW.game_format := v_org_format;
    RETURN NEW;
  END IF;

  -- UPDATE: nunca permite trocar a modalidade; apenas preenche nulos legados.
  IF NEW.game_format IS DISTINCT FROM OLD.game_format THEN
    IF OLD.game_format IS NULL THEN
      NEW.game_format := v_org_format;
    ELSIF NEW.game_format = v_org_format AND OLD.game_format IS DISTINCT FROM v_org_format THEN
      -- jogador legado de outra modalidade: mantem o valor historico intacto
      NEW.game_format := OLD.game_format;
    ELSE
      RAISE EXCEPTION 'A modalidade do jogador e permanente e nao pode ser alterada.'
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF NEW.game_format IS NULL THEN
    NEW.game_format := v_org_format;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_players_game_format_sync ON public.players;
CREATE TRIGGER trg_players_game_format_sync
  BEFORE INSERT OR UPDATE ON public.players
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_player_game_format();

-- -----------------------------------------------------------------------------
-- 4. MATCHES: partidas mantem referencia consistente a modalidade da org
-- -----------------------------------------------------------------------------

-- Backfill nao-destrutivo de partidas sem formato (usa a modalidade da org).
UPDATE public.matches m
   SET format = o.game_format
  FROM public.organizations o
 WHERE m.organization_id = o.id
   AND (m.format IS NULL OR pg_catalog.btrim(m.format) = '');

ALTER TABLE public.matches
  ALTER COLUMN format SET NOT NULL;

CREATE OR REPLACE FUNCTION public.enforce_match_game_format()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org_format TEXT;
BEGIN
  SELECT o.game_format INTO v_org_format
    FROM public.organizations o
   WHERE o.id = NEW.organization_id;

  IF v_org_format IS NULL THEN
    RAISE EXCEPTION 'Organizacao sem modalidade definida.' USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Toda partida nova usa a modalidade unica do racha.
    NEW.format := v_org_format;
    RETURN NEW;
  END IF;

  -- UPDATE: preserva o historico; nunca permite trocar a modalidade.
  IF NEW.format IS DISTINCT FROM OLD.format THEN
    IF OLD.format IS NULL THEN
      -- preenche lacuna historica com a modalidade do racha
      NEW.format := v_org_format;
    ELSIF NEW.format = v_org_format AND OLD.format IS DISTINCT FROM v_org_format THEN
      -- partida legada de outra modalidade: mantem o valor historico intacto
      NEW.format := OLD.format;
    ELSE
      RAISE EXCEPTION 'A modalidade da partida e permanente e nao pode ser alterada.'
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF NEW.format IS NULL THEN
    NEW.format := v_org_format;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_matches_game_format_sync ON public.matches;
CREATE TRIGGER trg_matches_game_format_sync
  BEFORE INSERT OR UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_match_game_format();

-- -----------------------------------------------------------------------------
-- 5. create_organization: modalidade OBRIGATORIA na criacao do racha
-- -----------------------------------------------------------------------------
-- Remove assinaturas antigas que criavam racha sem modalidade.
DROP FUNCTION IF EXISTS public.create_organization(TEXT);
DROP FUNCTION IF EXISTS public.create_organization(TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT,
  org_plan TEXT,
  org_game_format TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_org_id UUID;
  v_user_email TEXT;
  v_user_phone TEXT;
  v_email_confirmed_at TIMESTAMPTZ;
  v_phone_confirmed_at TIMESTAMPTZ;
  v_sub_status TEXT := 'expired';
  v_trial_ends TIMESTAMPTZ := NULL;
  v_claim_id UUID;
  v_phone_claim_id UUID;
  v_is_super_admin BOOLEAN;
  v_email_hash TEXT;
  v_phone_hash TEXT;
  v_historico_existente INTEGER;
  v_email_ok BOOLEAN;
  v_phone_ok BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Nao autenticado';
  END IF;

  IF org_name IS NULL OR pg_catalog.btrim(org_name) = '' THEN
    RAISE EXCEPTION 'Nome da organizacao invalido';
  END IF;

  IF org_plan NOT IN ('basico', 'premium') THEN
    RAISE EXCEPTION 'Plano invalido. Use "basico" ou "premium".';
  END IF;

  IF org_game_format IS NULL OR org_game_format NOT IN ('Fut5', 'Fut7', 'Fut11') THEN
    RAISE EXCEPTION 'Modalidade obrigatoria e invalida. Use Fut5, Fut7 ou Fut11.';
  END IF;

  SELECT email, phone, email_confirmed_at, phone_confirmed_at
    INTO v_user_email, v_user_phone, v_email_confirmed_at, v_phone_confirmed_at
    FROM auth.users
   WHERE id = auth.uid();

  v_email_ok := v_email_confirmed_at IS NOT NULL;
  v_phone_ok := v_phone_confirmed_at IS NOT NULL;

  IF NOT v_email_ok AND NOT v_phone_ok THEN
    RAISE EXCEPTION 'Confirme e-mail ou celular antes de criar o racha.';
  END IF;

  v_is_super_admin := public.is_platform_admin();
  v_email_hash := public.hash_identity(v_user_email);

  IF NOT v_is_super_admin THEN
    SELECT count(*)
      INTO v_historico_existente
      FROM public.trial_claims
     WHERE email_hash = v_email_hash OR user_id = auth.uid();

    IF v_historico_existente > 0 THEN
      IF v_phone_ok AND v_user_phone IS NOT NULL THEN
        PERFORM public.register_verified_trial_phone();
      END IF;
    ELSE
      IF v_phone_ok AND v_user_phone IS NOT NULL THEN
        v_phone_hash := public.hash_identity(public.normalize_phone_e164_br(v_user_phone));
      END IF;

      INSERT INTO public.trial_claims (
        user_id, email_hash, trial_started_at, trial_ends_at, phone_hash
      ) VALUES (
        auth.uid(), v_email_hash, NULL, NULL, v_phone_hash
      )
      ON CONFLICT DO NOTHING
      RETURNING id INTO v_claim_id;

      IF v_claim_id IS NOT NULL THEN
        IF v_phone_hash IS NOT NULL THEN
          INSERT INTO public.trial_phone_claims (
            trial_claim_id, user_id, phone_hash, verified_at
          ) VALUES (
            v_claim_id, auth.uid(), v_phone_hash, v_phone_confirmed_at
          )
          ON CONFLICT DO NOTHING
          RETURNING id INTO v_phone_claim_id;
        END IF;

        v_sub_status := 'trial';
        v_trial_ends := CURRENT_TIMESTAMP + interval '7 days';

        UPDATE public.trial_claims
           SET trial_started_at = CURRENT_TIMESTAMP,
               trial_ends_at = v_trial_ends,
               phone_hash = v_phone_hash
         WHERE id = v_claim_id;
      END IF;
    END IF;
  ELSE
    v_sub_status := 'trial';
    v_trial_ends := CURRENT_TIMESTAMP + interval '7 days';
  END IF;

  INSERT INTO public.organizations (
    name, plan_type, subscription_status, trial_ends_at, status_assinatura, paid_until, game_format
  ) VALUES (
    org_name,
    org_plan,
    v_sub_status,
    pg_catalog.coalesce(v_trial_ends, CURRENT_TIMESTAMP - interval '1 second'),
    CASE WHEN v_sub_status = 'trial' THEN 'trial' ELSE 'bloqueado' END,
    NULL,
    org_game_format
  )
  RETURNING id INTO new_org_id;

  IF v_claim_id IS NOT NULL THEN
    UPDATE public.trial_claims SET organization_id = new_org_id WHERE id = v_claim_id;
  END IF;
  IF v_phone_claim_id IS NOT NULL THEN
    UPDATE public.trial_phone_claims SET organization_id = new_org_id WHERE id = v_phone_claim_id;
  END IF;

  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');

  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, current_period_start, current_period_end, cancel_at_period_end
  ) VALUES (
    new_org_id, org_plan, v_sub_status, CURRENT_TIMESTAMP, v_trial_ends, false
  );

  RETURN new_org_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT, TEXT) TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. AUTOTESTE DE SEGURANCA (executado na propria migracao)
--    Tenta alterar a modalidade de um racha existente. Se o trigger de
--    imutabilidade NAO estiver ativo, a migracao falha com erro explicito.
--    Em caso de sucesso do bloqueio, nenhum dado e alterado.
-- -----------------------------------------------------------------------------

DO $$
DECLARE
  v_org_id UUID;
  v_format TEXT;
  v_other TEXT;
  v_blocked BOOLEAN := FALSE;
BEGIN
  SELECT id, game_format INTO v_org_id, v_format
    FROM public.organizations
   ORDER BY created_at
   LIMIT 1;

  IF v_org_id IS NULL THEN
    RAISE NOTICE 'Sem organizacoes cadastradas; trigger de imutabilidade criado.';
    RETURN;
  END IF;

  v_other := CASE WHEN v_format = 'Fut5' THEN 'Fut7' ELSE 'Fut5' END;

  BEGIN
    UPDATE public.organizations
       SET game_format = v_other
     WHERE id = v_org_id;

    -- Se chegou aqui, o banco permitiu a alteracao: restaura e falha.
    UPDATE public.organizations
       SET game_format = v_format
     WHERE id = v_org_id;
  EXCEPTION
    WHEN check_violation THEN
      v_blocked := TRUE;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FALHA DE SEGURANCA: a modalidade do racha pode ser alterada no banco.';
  END IF;

  RAISE NOTICE 'OK: alteracao direta da modalidade bloqueada pelo banco.';
END $$;

-- =============================================================================
-- FIM
-- =============================================================================
