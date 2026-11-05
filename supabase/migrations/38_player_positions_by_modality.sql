-- ==============================================================================
-- 38 - FutCRM - Padronização e Migração de Posições por Modalidade
-- ==============================================================================
-- ATENÇÃO: NÃO EXECUTADO AUTOMATICAMENTE.
-- Este script foi gerado como proposta não-destrutiva para padronização de
-- posições legadas de jogadores existentes nas modalidades FUT7 e FUT5.
-- ==============================================================================

-- 1. CONVERSÃO E PADRONIZAÇÃO DO FUT7 (4 Posições Oficiais: Goleiro, Zagueiro, Meia, Atacante)
--    - 'lateral' -> 'Zagueiro'
--    - 'volante' e 'ala' -> 'Meia'
--    - 'fixo' e 'fixo (zaga)' -> 'Zagueiro'
--    - 'pivo' e 'pivô' -> 'Atacante'
UPDATE public.players
SET position = 'Zagueiro'
WHERE (game_format = 'Fut7' OR game_format IS NULL)
  AND LOWER(TRIM(position)) IN ('lateral', 'fixo', 'fixo (zaga)', 'zaga');

UPDATE public.players
SET position = 'Meia'
WHERE (game_format = 'Fut7' OR game_format IS NULL)
  AND LOWER(TRIM(position)) IN ('volante', 'ala');

UPDATE public.players
SET position = 'Atacante'
WHERE (game_format = 'Fut7' OR game_format IS NULL)
  AND LOWER(TRIM(position)) IN ('pivo', 'pivô');

UPDATE public.players
SET position = 'Goleiro'
WHERE (game_format = 'Fut7' OR game_format IS NULL)
  AND LOWER(TRIM(position)) = 'goleiro';


-- 2. PADRONIZAÇÃO DO FUT5 (4 Posições Oficiais: Goleiro, Fixo (Zaga), Ala, Pivô)
--    - 'fixo', 'zaga', 'zagueiro' -> 'Fixo (Zaga)'
--    - 'lateral', 'volante', 'meia' -> 'Ala'
--    - 'atacante' -> 'Pivô'
UPDATE public.players
SET position = 'Fixo (Zaga)'
WHERE game_format = 'Fut5'
  AND LOWER(TRIM(position)) IN ('fixo', 'zaga', 'fixo (zaga)', 'zagueiro');

UPDATE public.players
SET position = 'Ala'
WHERE game_format = 'Fut5'
  AND LOWER(TRIM(position)) IN ('lateral', 'volante', 'meia');

UPDATE public.players
SET position = 'Pivô'
WHERE game_format = 'Fut5'
  AND LOWER(TRIM(position)) IN ('atacante', 'pivo', 'pivô');

UPDATE public.players
SET position = 'Goleiro'
WHERE game_format = 'Fut5'
  AND LOWER(TRIM(position)) = 'goleiro';


-- 3. PADRONIZAÇÃO DO FUT11 (6 Posições Oficiais: Goleiro, Zagueiro, Lateral, Volante, Meia, Atacante)
--    - 'ala' -> 'Meia'
--    - 'fixo' e 'fixo (zaga)' -> 'Zagueiro'
--    - 'pivo' e 'pivô' -> 'Atacante'
UPDATE public.players
SET position = 'Meia'
WHERE game_format = 'Fut11'
  AND LOWER(TRIM(position)) = 'ala';

UPDATE public.players
SET position = 'Zagueiro'
WHERE game_format = 'Fut11'
  AND LOWER(TRIM(position)) IN ('fixo', 'fixo (zaga)', 'zaga');

UPDATE public.players
SET position = 'Atacante'
WHERE game_format = 'Fut11'
  AND LOWER(TRIM(position)) IN ('pivo', 'pivô');

