import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { getAuthErrorMessage } from '../utils/authErrors';

const Register: React.FC = () => {
  const [name, setName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Obter e validar o plano selecionado inicialmente
  const rawPlan = location.state?.plan;
  const selectedPlan: 'basico' | 'premium' = (rawPlan === 'basico' || rawPlan === 'premium') ? rawPlan : 'basico';

  // Se já estiver logado, encaminha para onboarding
  React.useEffect(() => {
    if (user) {
      navigate('/onboarding', { replace: true });
    }
  }, [user, navigate]);

  React.useEffect(() => {
    let timer: any;
    if (resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCountdown]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!name.trim()) {
      setError('Por favor, informe seu nome.');
      setLoading(false);
      return;
    }

    if (!organizationName.trim()) {
      setError('Por favor, informe o nome do seu time/racha.');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('A senha deve ter no mínimo 6 caracteres.');
      setLoading(false);
      return;
    }

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: name.trim(),
            organization_name: organizationName.trim(),
            selected_plan: selectedPlan,
          },
        },
      });

      if (signUpError) {
        setError(getAuthErrorMessage(signUpError));
        setLoading(false);
        return;
      }
      
      if (!data || !data.user) {
        setError('Ocorreu um erro ao criar a conta. Por favor, tente novamente.');
        setLoading(false);
        return;
      }

      // Prevenção contra falsos positivos do Supabase (quando email já existe mas security rules mascaram erro)
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setError('Este e-mail já está em uso. Se for seu, tente fazer login.');
        setLoading(false);
        return;
      }

      if (data?.session) {
        // Se a sessão foi criada imediatamente (e-mail de confirmação desativado no Supabase local)
        navigate('/onboarding', { replace: true });
      } else {
        // Se o Supabase exigir confirmação por e-mail (fluxo padrão produção)
        setSuccess(true);
        setLoading(false);
      }
    } catch (err: any) {
      console.error('Erro no cadastro:', err);
      setError(getAuthErrorMessage(err));
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setResendLoading(true);
    setResendMessage(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        }
      });
      
      if (resendError) {
        throw resendError;
      }
      setResendMessage('E-mail de confirmação reenviado com sucesso! Verifique sua caixa de entrada.');
      setResendCountdown(30); // Inicia um tempo base de segurança caso não tenha rate limit explicito
    } catch (err: any) {
      console.error('Erro ao reenviar e-mail:', err);
      
      const errMsg = err?.message?.toLowerCase() || '';
      if (errMsg.includes('for security purposes') || errMsg.includes('rate limit') || err?.status === 429) {
        const match = err?.message?.match(/after (\d+) seconds/);
        const seconds = match ? parseInt(match[1], 10) : 52;
        setResendCountdown(seconds);
        setResendMessage(`Aguarde ${seconds} segundos para reenviar o e-mail de confirmação.`);
      } else {
        setResendMessage(getAuthErrorMessage(err));
      }
    } finally {
      setResendLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-[#050508] flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-white relative overflow-hidden font-sans">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
        
        <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
          <div className="bg-slate-950/90 py-8 px-6 shadow-2xl rounded-2xl border border-slate-800">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto mb-4">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 19v-8.93a2 2 0 01.89-1.664l8-5.333a2 2 0 012.22 0l8 5.333A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-2.25-1.5a2 2 0 00-2.22 0l-2.25 1.5" />
              </svg>
            </div>
            
            <h2 className="text-2xl font-black text-emerald-400 mb-2 uppercase tracking-tight">
              Confirme seu E-mail
            </h2>
            
            <p className="text-slate-300 text-sm mb-6 leading-relaxed text-center">
              Enviamos um link de confirmação para:<br />
              <strong className="text-white break-all">{email}</strong>
            </p>
            
            <p className="text-slate-400 text-xs mb-6">
              Clique no link enviado para ativar sua conta e iniciar seus 7 dias grátis.
            </p>

            {resendMessage && (
              <div className="mb-4 bg-primary/10 border border-primary/20 text-slate-300 p-2.5 rounded-lg text-xs text-center">
                {resendMessage}
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleResendEmail}
                disabled={resendLoading || resendCountdown > 0}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition-colors border border-slate-800 hover:border-slate-700 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {resendLoading ? 'Reenviando...' : resendCountdown > 0 ? `REENVIAR EM ${resendCountdown}s` : 'Reenviar E-mail'}
              </button>
              
              <Link
                to="/login"
                className="inline-block w-full py-3 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-primary/20"
              >
                Voltar para Entrar
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center py-6 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden bg-dark-950 font-sans">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-neon-green/10 blur-[150px] mix-blend-screen animate-pulse duration-[6000ms]"></div>
        <div className="absolute bottom-[10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-neon-cyan/10 blur-[120px] mix-blend-screen animate-pulse duration-[4000ms]"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03]"></div>
      </div>

      <div className="w-full max-w-sm relative z-10 flex flex-col items-center">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-dark-800 border border-white/10 mb-4 shadow-[0_0_15px_rgba(0,255,136,0.1)]">
            <svg className="w-6 h-6 text-neon-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            Criar sua conta
          </h2>
        </div>

        <div className="w-full bg-dark-900/60 backdrop-blur-xl p-6 sm:p-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] rounded-2xl border border-white/10 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-gradient-to-r from-transparent via-neon-green/30 to-transparent"></div>

          <form className="space-y-4" onSubmit={handleRegister}>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-2.5 rounded-lg text-sm text-center flex items-center justify-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="leading-tight">{error}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Nome completo</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500 group-focus-within:text-neon-cyan transition-colors">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full rounded-xl border border-white/10 bg-dark-800/50 py-2.5 pl-9 pr-3 text-white placeholder-gray-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan focus:bg-dark-800 transition-all text-sm"
                  placeholder="Seu nome"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Nome do Time / Racha</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500 group-focus-within:text-neon-cyan transition-colors">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="block w-full rounded-xl border border-white/10 bg-dark-800/50 py-2.5 pl-9 pr-3 text-white placeholder-gray-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan focus:bg-dark-800 transition-all text-sm"
                  placeholder="Ex: Tabelinha FC, Racha de Quarta"
                />
              </div>
            </div>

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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Senha</label>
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

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Confirmar</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500 group-focus-within:text-neon-cyan transition-colors">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="block w-full rounded-xl border border-white/10 bg-dark-800/50 py-2.5 pl-9 pr-3 text-white placeholder-gray-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan focus:bg-dark-800 transition-all text-sm"
                    placeholder="••••••••"
                    style={{ colorScheme: 'dark' }}
                  />
                </div>
              </div>
            </div>

            {/* Exibição Visual do Plano Escolhido */}
            <div className="p-3 bg-dark-800/80 rounded-xl border border-white/5 flex items-center justify-between text-xs">
              <div>
                <span className="text-gray-400">Plano Selecionado:</span>
                <div className="font-extrabold uppercase mt-0.5 flex items-center gap-1.5">
                  {selectedPlan === 'premium' ? (
                    <>
                      <span className="text-yellow-400">👑 Plano Premium</span>
                      <span className="text-gray-500 font-normal">(R$ 29,90/mês)</span>
                    </>
                  ) : (
                    <>
                      <span className="text-blue-400">⭐ Plano Básico</span>
                      <span className="text-gray-500 font-normal">(R$ 19,90/mês)</span>
                    </>
                  )}
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold rounded uppercase tracking-wider text-[9px]">
                  ⚡ 7 Dias Grátis
                </span>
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
                    Processando...
                  </>
                ) : (
                  'Criar conta e começar teste grátis'
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <span className="text-sm text-gray-500">Já possui cadastro? </span>
            <Link
              to="/login"
              className="text-sm font-medium text-neon-green hover:text-[#00d070] transition-colors underline-offset-4 hover:underline"
            >
              Fazer login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
