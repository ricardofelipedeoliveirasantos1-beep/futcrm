-- ==========================================
-- CRMFUT SaaS — Schema Inicial Oficial
-- ==========================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 2. TABELAS
-- ==========================================

-- 2.1 Profiles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.2 Organizations
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.3 Organization Members
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('proprietario', 'administrador', 'assistente', 'tesoureiro', 'visitante')),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(organization_id, user_id)
);

-- 2.4 Settings
CREATE TABLE settings (
  organization_id UUID PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  monthly_fee NUMERIC(10,2) DEFAULT 60.00,
  default_daily_fee NUMERIC(10,2) DEFAULT 20.00,
  default_location TEXT,
  default_match_time TIME,
  team_names JSONB DEFAULT '["Time 1", "Time 2", "Time 3", "Time 4"]'::jsonb,
  logo_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.5 Players
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  nickname TEXT,
  position TEXT,
  category TEXT,
  daily_value NUMERIC(10,2) DEFAULT 0.00,
  photo_url TEXT,
  birth_date DATE,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(id, organization_id)
);

-- 2.6 Matches
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  match_date DATE NOT NULL,
  match_time TIME,
  location TEXT,
  format TEXT,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'finished')),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(id, organization_id)
);

-- 2.7 Match Players
CREATE TABLE match_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  match_id UUID NOT NULL,
  player_id UUID NOT NULL,
  team_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  FOREIGN KEY (match_id, organization_id) REFERENCES matches(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (player_id, organization_id) REFERENCES players(id, organization_id) ON DELETE CASCADE,
  UNIQUE(organization_id, match_id, player_id) 
);

-- 2.8 Match Player Stats
CREATE TABLE match_player_stats (
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  match_id UUID NOT NULL,
  player_id UUID NOT NULL,
  goals INTEGER DEFAULT 0,
  assists INTEGER DEFAULT 0,
  yellow_cards INTEGER DEFAULT 0,
  blue_cards INTEGER DEFAULT 0,
  red_cards INTEGER DEFAULT 0,
  placement TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (match_id, player_id),
  FOREIGN KEY (organization_id, match_id, player_id) REFERENCES match_players(organization_id, match_id, player_id) ON DELETE CASCADE
);

-- 2.9 Monthly Payments
CREATE TABLE monthly_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  player_id UUID NOT NULL,
  payment_month DATE NOT NULL CHECK (payment_month = date_trunc('month', payment_month)::date),
  amount NUMERIC(10,2) NOT NULL,
  paid BOOLEAN DEFAULT false,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  FOREIGN KEY (player_id, organization_id) REFERENCES players(id, organization_id) ON DELETE CASCADE,
  UNIQUE(organization_id, player_id, payment_month)
);

-- 2.10 Expenses
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  expense_date DATE NOT NULL,
  paid BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.11 Notices
CREATE TABLE notices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  importance TEXT DEFAULT 'normal' CHECK (importance IN ('grave', 'importante', 'normal')),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- ==========================================
-- 3. FUNÇÕES E TRIGGERS GERAIS
-- ==========================================

-- Trigger para automatizar a criação do Profile no Auth do Supabase
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger genérico para impedir alteração de organization_id (cross-tenant)
CREATE OR REPLACE FUNCTION public.prevent_cross_tenant_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
    RAISE EXCEPTION 'Alteração de organization_id é estritamente proibida.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER prevent_org_change_members BEFORE UPDATE ON public.organization_members FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();
CREATE TRIGGER prevent_org_change_players BEFORE UPDATE ON public.players FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();
CREATE TRIGGER prevent_org_change_matches BEFORE UPDATE ON public.matches FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();
CREATE TRIGGER prevent_org_change_match_players BEFORE UPDATE ON public.match_players FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();
CREATE TRIGGER prevent_org_change_match_player_stats BEFORE UPDATE ON public.match_player_stats FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();
CREATE TRIGGER prevent_org_change_monthly_payments BEFORE UPDATE ON public.monthly_payments FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();
CREATE TRIGGER prevent_org_change_expenses BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();
CREATE TRIGGER prevent_org_change_notices BEFORE UPDATE ON public.notices FOR EACH ROW EXECUTE PROCEDURE public.prevent_cross_tenant_update();


-- ==========================================
-- 4. FUNÇÕES MULTI-TENANT E AUTORIZAÇÃO
-- ==========================================

-- Verifica se o usuário autenticado é membro da organização
CREATE OR REPLACE FUNCTION public.is_org_member(check_org_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.organization_members 
    WHERE organization_id = check_org_id 
      AND user_id = auth.uid()
  );
END;
$$;

-- Retorna a Role atual do usuário na organização
CREATE OR REPLACE FUNCTION public.get_org_role(check_org_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role 
  FROM public.organization_members 
  WHERE organization_id = check_org_id 
    AND user_id = auth.uid();
  RETURN v_role;
END;
$$;

-- Criação Inicial da Organização (Cria Org, Settings, Proprietário e Assinatura/Plano)
CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT,
  org_plan TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  -- Autenticação
  IF auth.uid() IS NULL THEN 
    RAISE EXCEPTION 'Não autenticado'; 
  END IF;
  
  -- Validação do nome (proteção contra NULL e vazio)
  IF org_name IS NULL OR trim(org_name) = '' THEN 
    RAISE EXCEPTION 'Nome da organização inválido'; 
  END IF;
  
  -- Validação do plano (FAIL CLOSED)
  IF org_plan NOT IN ('basico', 'premium') THEN
    RAISE EXCEPTION 'Plano inválido. Use "basico" ou "premium".';
  END IF;

  -- Criar organização com o plano escolhido
  INSERT INTO public.organizations (name, plan_type, subscription_status, trial_ends_at) 
  VALUES (org_name, org_plan, 'trial', now() + interval '7 days') 
  RETURNING id INTO new_org_id;
  
  -- Criar configurações padrão
  INSERT INTO public.settings (organization_id) VALUES (new_org_id);
  
  -- Registrar proprietário
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'proprietario');
  
  -- Criar subscription com o MESMO plano
  INSERT INTO public.subscriptions (
    organization_id, plan_type, status, 
    current_period_start, current_period_end, cancel_at_period_end
  )
  VALUES (new_org_id, org_plan, 'trial', now(), now() + interval '7 days', false);

  RETURN new_org_id;
END;
$$;

-- Wrapper de compatibilidade que cria Básico se plano não for especificado
CREATE OR REPLACE FUNCTION public.create_organization(
  org_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.create_organization(org_name, 'basico');
END;
$$;

-- Restrição de Execução Pública
REVOKE EXECUTE ON FUNCTION public.is_org_member(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_org_member(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_org_member(UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_org_role(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_org_role(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_org_role(UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_organization(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT) TO authenticated;


-- ==========================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ==========================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_player_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------
-- PROFILES (Global)
-- -----------------------------------------------------
CREATE POLICY "Leitura de perfis" ON profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "Editar próprio perfil" ON profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- -----------------------------------------------------
-- ORGANIZATIONS
-- -----------------------------------------------------
CREATE POLICY "Leitura de orgs associadas" ON organizations FOR SELECT USING ( public.is_org_member(id) );
CREATE POLICY "Edição de orgs (Prop/Admin)" ON organizations FOR UPDATE 
USING ( public.get_org_role(id) IN ('proprietario', 'administrador') )
WITH CHECK ( public.get_org_role(id) IN ('proprietario', 'administrador') );

-- -----------------------------------------------------
-- ORGANIZATION_MEMBERS
-- -----------------------------------------------------
CREATE POLICY "Leitura de membros" ON organization_members FOR SELECT USING ( public.is_org_member(organization_id) );

-- Inserção de Membros: 
-- Proprietário insere admin/assistente/tesoureiro/visitante
-- Admin insere assistente/tesoureiro/visitante
CREATE POLICY "Inserir membros" ON organization_members FOR INSERT 
WITH CHECK (
  (public.get_org_role(organization_id) = 'proprietario' AND role IN ('administrador', 'assistente', 'tesoureiro', 'visitante')) OR
  (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
);

-- Edição de Membros: 
-- Proprietário edita admin/assistente/tesoureiro/visitante (Ninguém edita proprietário)
-- Admin só edita assistente/tesoureiro/visitante
CREATE POLICY "Editar membros" ON organization_members FOR UPDATE 
USING (
  (public.get_org_role(organization_id) = 'proprietario' AND role != 'proprietario') OR
  (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
)
WITH CHECK (
  (public.get_org_role(organization_id) = 'proprietario' AND role != 'proprietario') OR
  (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
);

-- Exclusão de Membros:
-- Proprietário exclui qualquer membro menos ele mesmo
-- Admin exclui apenas assistente/tesoureiro/visitante
CREATE POLICY "Deletar membros" ON organization_members FOR DELETE 
USING (
  (public.get_org_role(organization_id) = 'proprietario' AND role != 'proprietario') OR
  (public.get_org_role(organization_id) = 'administrador' AND role IN ('assistente', 'tesoureiro', 'visitante'))
);

-- -----------------------------------------------------
-- SETTINGS
-- -----------------------------------------------------
CREATE POLICY "Leitura de settings" ON settings FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Edição de settings" ON settings FOR UPDATE 
USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador') )
WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador') );

-- -----------------------------------------------------
-- PLAYERS
-- -----------------------------------------------------
CREATE POLICY "Leitura de jogadores" ON players FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Inserir jogadores" ON players FOR INSERT WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Editar jogadores" ON players FOR UPDATE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') ) WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Excluir jogadores" ON players FOR DELETE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );

-- -----------------------------------------------------
-- MATCHES
-- -----------------------------------------------------
CREATE POLICY "Leitura de partidas" ON matches FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Inserir partidas" ON matches FOR INSERT WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Editar partidas" ON matches FOR UPDATE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') ) WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Excluir partidas" ON matches FOR DELETE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );

-- -----------------------------------------------------
-- MATCH_PLAYERS
-- -----------------------------------------------------
CREATE POLICY "Leitura de match_players" ON match_players FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Inserir match_players" ON match_players FOR INSERT WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Editar match_players" ON match_players FOR UPDATE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') ) WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Excluir match_players" ON match_players FOR DELETE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );

-- -----------------------------------------------------
-- MATCH_PLAYER_STATS
-- -----------------------------------------------------
CREATE POLICY "Leitura de estatísticas" ON match_player_stats FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Inserir estatísticas" ON match_player_stats FOR INSERT WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Editar estatísticas" ON match_player_stats FOR UPDATE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') ) WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );
CREATE POLICY "Excluir estatísticas" ON match_player_stats FOR DELETE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'assistente') );

-- -----------------------------------------------------
-- MONTHLY_PAYMENTS (FINANCEIRO)
-- -----------------------------------------------------
CREATE POLICY "Leitura de mensalidades" ON monthly_payments FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Inserir mensalidades" ON monthly_payments FOR INSERT WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') );
CREATE POLICY "Editar mensalidades" ON monthly_payments FOR UPDATE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') ) WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') );
CREATE POLICY "Excluir mensalidades" ON monthly_payments FOR DELETE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') );

-- -----------------------------------------------------
-- EXPENSES (FINANCEIRO)
-- -----------------------------------------------------
CREATE POLICY "Leitura de despesas" ON expenses FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Inserir despesas" ON expenses FOR INSERT WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') );
CREATE POLICY "Editar despesas" ON expenses FOR UPDATE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') ) WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') );
CREATE POLICY "Excluir despesas" ON expenses FOR DELETE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador', 'tesoureiro') );

-- -----------------------------------------------------
-- NOTICES (AVISOS)
-- -----------------------------------------------------
CREATE POLICY "Leitura de avisos" ON notices FOR SELECT USING ( public.is_org_member(organization_id) );
CREATE POLICY "Inserir avisos" ON notices FOR INSERT WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador') );
CREATE POLICY "Editar avisos" ON notices FOR UPDATE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador') ) WITH CHECK ( public.get_org_role(organization_id) IN ('proprietario', 'administrador') );
CREATE POLICY "Excluir avisos" ON notices FOR DELETE USING ( public.get_org_role(organization_id) IN ('proprietario', 'administrador') );
