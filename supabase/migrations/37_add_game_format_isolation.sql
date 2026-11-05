-- ==============================================================================
-- 37 - FutCRM - Isolamento de Dados por Modalidade de Futebol (Fut5, Fut7, Fut11)
-- ==============================================================================
-- OBJETIVO:
--   1. Definir FUT7 como formato padrão global do sistema.
--   2. Adicionar coluna game_format em organizations e players.
--   3. Preservar 100% dos dados históricos existentes associando-os ao FUT7.
--   4. Garantir integridade referencial e isolamento por organization_id + game_format.
-- ==============================================================================

-- 1. TABELA ORGANIZATIONS: Adicionar coluna game_format com padrão 'Fut7'
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS game_format TEXT NOT NULL DEFAULT 'Fut7';

-- Adicionar constraint de validação de formato em organizations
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

-- Atualizar organizações existentes garantindo que nenhuma fique nula
UPDATE public.organizations
SET game_format = 'Fut7'
WHERE game_format IS NULL;


-- 2. TABELA PLAYERS: Adicionar coluna game_format com padrão 'Fut7'
ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS game_format TEXT NOT NULL DEFAULT 'Fut7';

-- Adicionar constraint de validação de formato em players
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_players_game_format'
  ) THEN
    ALTER TABLE public.players
      ADD CONSTRAINT chk_players_game_format
      CHECK (game_format IN ('Fut5', 'Fut7', 'Fut11'));
  END IF;
END $$;

-- Backfill não-destrutivo: Todos os jogadores existentes são associados ao FUT7
UPDATE public.players
SET game_format = 'Fut7'
WHERE game_format IS NULL;

-- Criar índice composto para otimizar filtros por organização e modalidade
CREATE INDEX IF NOT EXISTS idx_players_org_game_format
  ON public.players(organization_id, game_format);


-- 3. TABELA MATCHES: Validar formato e backfill das partidas existentes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_matches_format'
  ) THEN
    ALTER TABLE public.matches
      ADD CONSTRAINT chk_matches_format
      CHECK (format IN ('Fut5', 'Fut7', 'Fut11'));
  END IF;
END $$;

-- Backfill não-destrutivo: Partidas existentes sem formato atribuído passam a ser FUT7
UPDATE public.matches
SET format = 'Fut7'
WHERE format IS NULL;

-- Criar índice composto para otimizar filtros de histórico por organização e formato
CREATE INDEX IF NOT EXISTS idx_matches_org_format
  ON public.matches(organization_id, format);


-- 4. FUNÇÃO create_organization: Garantir que novas organizações já nasçam com FUT7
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

  INSERT INTO public.organizations (name, plan_type, subscription_status, trial_ends_at, game_format) 
  VALUES (org_name, 'premium', 'trial', now() + interval '7 days', 'Fut7') 
  RETURNING id INTO new_org_id;
  
  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');
  
  INSERT INTO public.subscriptions (organization_id, plan_type, status, current_period_start, current_period_end, cancel_at_period_end)
  VALUES (new_org_id, 'premium', 'trial', now(), now() + interval '7 days', false);

  RETURN new_org_id;
END;
$$;

