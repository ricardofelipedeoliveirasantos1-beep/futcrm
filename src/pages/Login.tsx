import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { getAuthErrorMessage } from '../utils/authErrors';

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

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { loginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isDev = isDevEnvironment();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const cleanEmail = email.trim().toLowerCase();

    // Validação estrita do Modo de Teste Super Admin (exclusivo para dev/local)
    if (isDev && cleanEmail === 'admin@futcrm.test') {
      if (password === 'FutCRM@2026') {
        const success = loginDemo(cleanEmail, password);
        if (success) {
          const from = location.state?.from || '/super-admin';
          navigate(from, { replace: true });
          return;
        }
      }
      // Rejeita qualquer outra senha para o usuário de teste
      setError('E-mail ou senha incorretos.');
      setLoading(false);
      return;
    }

    // Fluxo padrão via Supabase Auth
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(getAuthErrorMessage(error));
      setLoading(false);
    } else {
      const from = location.state?.from || '/';
      navigate(from, { replace: true });
    }
  };

  const handleAutofillDemo = () => {
    setEmail('admin@futcrm.test');
    setPassword('FutCRM@2026');
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center py-6 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden bg-dark-950 font-sans">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-neon-cyan/10 blur-[120px] mix-blend-screen animate-pulse duration-[4000ms]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-neon-green/10 blur-[120px] mix-blend-screen animate-pulse duration-[5000ms]"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03]"></div>
      </div>

      <div className="w-full max-w-sm relative z-10 flex flex-col items-center">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-dark-800 border border-white/10 mb-4 shadow-[0_0_15px_rgba(0,255,136,0.1)]">
            <svg className="w-6 h-6 text-neon-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            Entrar no <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan to-neon-green">CRMFUT</span>
          </h2>
        </div>

        <div className="w-full bg-dark-900/60 backdrop-blur-xl p-6 sm:p-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] rounded-2xl border border-white/10 relative">
          
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-gradient-to-r from-transparent via-neon-green/30 to-transparent"></div>

          <form className="space-y-4" onSubmit={handleLogin}>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-2.5 rounded-lg text-sm text-center flex items-center justify-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="leading-tight">{error}</span>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">E-mail</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500 group-focus-within:text-neon-cyan transition-colors">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-xl border border-white/10 bg-dark-800/50 py-2.5 pl-9 pr-3 text-white placeholder-gray-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan focus:bg-dark-800 transition-all text-sm"
                  placeholder="seu@email.com"
                  style={{ colorScheme: 'dark' }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-gray-300">Senha</label>
                <Link to="/forgot-password" className="text-xs font-medium text-gray-400 hover:text-neon-cyan transition-colors">
                  Esqueci minha senha
                </Link>
              </div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500 group-focus-within:text-neon-cyan transition-colors">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-xl border border-white/10 bg-dark-800/50 py-2.5 pl-9 pr-3 text-white placeholder-gray-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan focus:bg-dark-800 transition-all text-sm"
                  placeholder="••••••••"
                  style={{ colorScheme: 'dark' }}
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="group relative flex w-full justify-center items-center gap-2 rounded-xl bg-gradient-to-r from-neon-green to-[#00d070] py-2.5 px-4 text-sm font-bold text-dark-950 shadow-[0_0_15px_rgba(0,255,136,0.2)] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] hover:scale-[1.01] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neon-green focus:ring-offset-dark-950 disabled:opacity-70 disabled:hover:scale-100 disabled:cursor-not-allowed overflow-hidden"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-dark-950" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Entrando...</span>
                  </>
                ) : (
                  <span>Entrar</span>
                )}
              </button>
            </div>
          </form>

          {/* Card de Testes para Ambiente Local / Homologação */}
          {isDev && (
            <div className="mt-5 p-3.5 bg-blue-950/40 border border-blue-500/30 rounded-xl text-left">
              <div className="flex items-center justify-between text-blue-400 font-bold text-xs mb-2">
                <span className="flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  🧪 Modo de Acesso Livre (Testes)
                </span>
                <button
                  type="button"
                  onClick={handleAutofillDemo}
                  className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white font-semibold px-2 py-0.5 rounded transition cursor-pointer"
                >
                  Preencher
                </button>
              </div>
              <div className="text-slate-300 font-mono text-[11px] space-y-1">
                <div>E-mail: <span className="text-white font-semibold">admin@futcrm.test</span></div>
                <div>Senha: <span className="text-white font-semibold">FutCRM@2026</span></div>
              </div>
              <div className="mt-2 text-[10px] text-slate-400 leading-tight">
                Acesso Super Admin com navegação irrestrita por todas as abas e simulador de planos.
              </div>
            </div>
          )}

          <div className="mt-6 text-center">
            <span className="text-sm text-gray-500">Novo por aqui? </span>
            <Link
              to="/register"
              className="text-sm font-medium text-neon-green hover:text-[#00d070] transition-colors underline-offset-4 hover:underline"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
