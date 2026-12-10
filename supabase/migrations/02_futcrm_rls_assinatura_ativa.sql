-- =============================================================================
-- 02 - FutCRM - Blindagem RLS por Assinatura Ativa
-- Aplicar no SQL Editor DEPOIS da migration da Parte 1 (racha_tem_acesso_ativo).
-- Substitui as políticas anteriores das tabelas abaixo por versões que exigem
-- membro da organização + public.racha_tem_acesso_ativo(organization_id).
-- =============================================================================

DO $$
BEGIN
  IF to_regprocedure('public.racha_tem_acesso_ativo(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Parte 1 não aplicada: public.racha_tem_acesso_ativo(uuid) não existe.';
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 1. Habilita RLS nas tabelas operacionais e nas tabelas de identidade
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_player_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

-- Remove TODAS as políticas anteriores destas tabelas para não deixar
-- política permissiva acidental (as permissões são recriadas abaixo).
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename IN (
         'profiles', 'organizations', 'organization_members',
         'settings', 'players', 'matches', 'match_players',
         'match_player_stats', 'monthly_payments', 'expenses', 'notices'
       )
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 2. Exceções mínimas: perfis, organizations e vínculo de membro
--    (sem verificação de assinatura, para o app exibir o paywall)
-- -----------------------------------------------------------------------------

CREATE POLICY "rls_assinatura_profiles_select"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY "rls_assinatura_profiles_update"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "rls_assinatura_organizations_select"
  ON public.organizations FOR SELECT TO authenticated
  USING (
    public.is_org_member(id)
    OR auth.jwt() ->> 'email' = 'ricardofelipedeoliveirasantos1@gmail.com'
  );

CREATE POLICY "rls_assinatura_organizations_update"
  ON public.organizations FOR UPDATE TO authenticated
  USING (public.get_org_role(id) IN ('proprietario', 'administrador'))
  WITH CHECK (public.get_org_role(id) IN ('proprietario', 'administrador'));

CREATE POLICY "rls_assinatura_members_select"
  ON public.organization_members FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_members_insert"
  ON public.organization_members FOR INSERT TO authenticated
  WITH CHECK (
    (public.get_org_role(organization_id) = 'proprietario' AND role IN ('administrador', 'assistente', 'tesoureiro', 'visitante'))
    OR
    (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
  );

CREATE POLICY "rls_assinatura_members_update"
  ON public.organization_members FOR UPDATE TO authenticated
  USING (
    (public.get_org_role(organization_id) = 'proprietario' AND role <> 'proprietario')
    OR
    (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
  )
  WITH CHECK (
    (public.get_org_role(organization_id) = 'proprietario' AND role <> 'proprietario')
    OR
    (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
  );

CREATE POLICY "rls_assinatura_members_delete"
  ON public.organization_members FOR DELETE TO authenticated
  USING (
    (public.get_org_role(organization_id) = 'proprietario' AND role <> 'proprietario')
    OR
    (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
  );

-- -----------------------------------------------------------------------------
-- 3. Tabelas operacionais: membro + assinatura ativa
-- -----------------------------------------------------------------------------

CREATE POLICY "rls_assinatura_settings_select"
  ON public.settings FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_settings_insert"
  ON public.settings FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

CREATE POLICY "rls_assinatura_settings_update"
  ON public.settings FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

CREATE POLICY "rls_assinatura_settings_delete"
  ON public.settings FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) = 'proprietario');

CREATE POLICY "rls_assinatura_players_select"
  ON public.players FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_players_insert"
  ON public.players FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_players_update"
  ON public.players FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_players_delete"
  ON public.players FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_matches_select"
  ON public.matches FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_matches_insert"
  ON public.matches FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_matches_update"
  ON public.matches FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_matches_delete"
  ON public.matches FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_match_players_select"
  ON public.match_players FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_match_players_insert"
  ON public.match_players FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_match_players_update"
  ON public.match_players FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_match_players_delete"
  ON public.match_players FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_stats_select"
  ON public.match_player_stats FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_stats_insert"
  ON public.match_player_stats FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_stats_update"
  ON public.match_player_stats FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_stats_delete"
  ON public.match_player_stats FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente'));

CREATE POLICY "rls_assinatura_mensalidades_select"
  ON public.monthly_payments FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_mensalidades_insert"
  ON public.monthly_payments FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "rls_assinatura_mensalidades_update"
  ON public.monthly_payments FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "rls_assinatura_mensalidades_delete"
  ON public.monthly_payments FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "rls_assinatura_despesas_select"
  ON public.expenses FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_despesas_insert"
  ON public.expenses FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "rls_assinatura_despesas_update"
  ON public.expenses FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "rls_assinatura_despesas_delete"
  ON public.expenses FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro'));

CREATE POLICY "rls_assinatura_avisos_select"
  ON public.notices FOR SELECT TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id) AND public.is_org_member(organization_id));

CREATE POLICY "rls_assinatura_avisos_insert"
  ON public.notices FOR INSERT TO authenticated
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

CREATE POLICY "rls_assinatura_avisos_update"
  ON public.notices FOR UPDATE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'))
  WITH CHECK (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

CREATE POLICY "rls_assinatura_avisos_delete"
  ON public.notices FOR DELETE TO authenticated
  USING (public.racha_tem_acesso_ativo(organization_id)
         AND public.get_org_role(organization_id) IN ('proprietario', 'administrador'));

-- =============================================================================
-- FIM - BLINDAGEM RLS
-- =============================================================================
