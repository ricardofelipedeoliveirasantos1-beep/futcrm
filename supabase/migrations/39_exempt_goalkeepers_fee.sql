-- ==============================================================================
-- 39 - FutCRM - Regra de Isenção Financeira Permanente para Goleiros
-- ==============================================================================
-- ATENÇÃO: NÃO EXECUTADO AUTOMATICAMENTE.
-- Este script foi gerado como proposta segura para atualização e auditoria
-- dos valores de diária/mensalidade de atletas cadastrados como Goleiro.
-- ==============================================================================

-- 1. Atualizar o valor financeiro direto de todos os goleiros para R$ 0,00
--    (Nas modalidades FUT5, FUT7 e FUT11)
UPDATE public.players
SET daily_value = 0
WHERE LOWER(TRIM(position)) = 'goleiro';

-- 2. Comentário explicativo de integridade
-- Goleiros permanecem com cadastro ativo para jogos, montagem de times, sorteio
-- e estatísticas esportivas, possuindo isenção financeira automática permanente (OFF / ISENTO).

