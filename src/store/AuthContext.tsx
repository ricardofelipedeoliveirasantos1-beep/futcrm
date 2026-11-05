import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { Session, User } from '@supabase/supabase-js';

// Verificação de ambiente seguro para desenvolvimento / homologação local
const isDevEnvironment = () => {
  return (
    import.meta.env.DEV ||
    (typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname.endsWith('.localhost')))
  );
};

// Usuário e sessão simulados do Super Admin para testes
export const DEMO_ADMIN_USER: User = {
  id: 'demo-super-admin-id',
  app_metadata: { provider: 'demo', providers: ['demo'], role: 'super_admin' },
  user_metadata: {
    name: 'Super Admin Demo',
    full_name: 'Super Admin (Modo de Teste)',
    is_super_admin: true,
  },
  aud: 'authenticated',
  confirmation_sent_at: '2026-01-01T00:00:00.000Z',
  recovery_sent_at: '',
  email_change_sent_at: '',
  new_email: '',
  invited_at: '',
  action_link: '',
  email: 'admin@futcrm.test',
  phone: '',
  created_at: '2026-01-01T00:00:00.000Z',
  confirmed_at: '2026-01-01T00:00:00.000Z',
  email_confirmed_at: '2026-01-01T00:00:00.000Z',
  phone_confirmed_at: '',
  last_sign_in_at: new Date().toISOString(),
  role: 'authenticated',
  updated_at: new Date().toISOString(),
  identities: [],
  factors: [],
} as unknown as User;

export const DEMO_ADMIN_SESSION: Session = {
  access_token: 'demo-token-futcrm-test-superadmin',
  token_type: 'bearer',
  expires_in: 3600 * 24 * 7,
  expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 7,
  refresh_token: 'demo-refresh-token-futcrm',
  user: DEMO_ADMIN_USER,
};

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDemoAuth: boolean;
  loginDemo: (email: string, pass: string) => boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isDemoAuth, setIsDemoAuth] = useState<boolean>(false);

  useEffect(() => {
    // 1. Verifica se há sessão de demonstração ativa salva em localStorage (apenas em dev)
    if (isDevEnvironment()) {
      const demoSaved = localStorage.getItem('futcrm_demo_session') === 'true';
      if (demoSaved) {
        setUser(DEMO_ADMIN_USER);
        setSession(DEMO_ADMIN_SESSION);
        setIsDemoAuth(true);
        setLoading(false);
        return;
      }
    }

    // 2. Carregar sessão padrão do Supabase
    supabase.auth.getSession().then(({ data: { session } }) => {
      // Se não estiver em modo demo, adota a sessão do Supabase
      if (!isDemoAuth) {
        setSession(session);
        setUser(session?.user ?? null);
      }
      setLoading(false);
    });

    // 3. Escutar mudanças na sessão do Supabase
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isDevEnvironment() && localStorage.getItem('futcrm_demo_session') === 'true') {
        // Preserva o modo demo ativo
        return;
      }
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [isDemoAuth]);

  /**
   * Login exclusivo para modo de demonstração local
   * Valida credenciais fictícias estritas:
   * E-mail: admin@futcrm.test
   * Senha: FutCRM@2026
   */
  const loginDemo = (emailInput: string, passwordInput: string): boolean => {
    if (!isDevEnvironment()) {
      return false;
    }

    const cleanEmail = emailInput.trim().toLowerCase();
    if (cleanEmail === 'admin@futcrm.test' && passwordInput === 'FutCRM@2026') {
      localStorage.setItem('futcrm_demo_session', 'true');
      setIsDemoAuth(true);
      setUser(DEMO_ADMIN_USER);
      setSession(DEMO_ADMIN_SESSION);
      setLoading(false);
      return true;
    }

    return false;
  };

  const signOut = async () => {
    if (isDevEnvironment()) {
      localStorage.removeItem('futcrm_demo_session');
      localStorage.removeItem('active_organization_id');
      localStorage.removeItem('futcrm_admin_sim_mode');
    }
    setIsDemoAuth(false);
    setUser(null);
    setSession(null);
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Erro ao deslogar do Supabase:', e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isDemoAuth, loginDemo, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
