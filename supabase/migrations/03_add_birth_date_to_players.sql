-- Adiciona o campo birth_date à tabela players de forma segura
ALTER TABLE public.players ADD COLUMN IF NOT EXISTS birth_date DATE NULL;
