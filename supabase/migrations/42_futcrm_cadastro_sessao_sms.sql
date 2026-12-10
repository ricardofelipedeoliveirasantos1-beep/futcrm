-- ==========================================
-- 42 - FutCRM - Sessao para confirmacao por SMS (e-mail confirmado no fluxo)
-- Aplicar no SQL Editor do Supabase. Idempotente.
-- ==========================================

-- 1. Backfill: usuarios que confirmaram o celular via SMS sem confirmar o e-mail
--    (fluxo legado ou antes da correcao que confirma o e-mail junto com o celular).
--    Com isso, esses usuarios conseguem entrar normalmente com e-mail e senha, sem
--    desativar a exigencia global de confirmacao de e-mail do Supabase Auth.
UPDATE auth.users
   SET email_confirmed_at = COALESCE(email_confirmed_at, phone_confirmed_at, CURRENT_TIMESTAMP)
 WHERE phone_confirmed_at IS NOT NULL
   AND email_confirmed_at IS NULL;

-- 2. Normaliza o metadata de verificacao para usuarios confirmados por SMS.
UPDATE auth.users
   SET user_metadata = COALESCE(user_metadata, '{}'::jsonb) || jsonb_build_object(
         'verification_method', 'sms',
         'phone_verified', true,
         'email_verified', true
       )
 WHERE phone_confirmed_at IS NOT NULL
   AND COALESCE(user_metadata ->> 'verification_method', '') <> 'sms';

-- ==========================================
-- FIM
-- ==========================================