import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { getAuthErrorMessage } from '../utils/authErrors';
import { useAuth } from '../store/AuthContext';
import { SUPER_ADMIN_EMAIL } from '../components/TrialExpiredPaywall';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = location.state?.from?.pathname || '/dashboard';
  const queryParams = new URLSearchParams(location.search);
  const urlError = queryParams.get('error');
  const urlErrorCode = queryParams.get('error_code');
  const urlErrorDesc = queryParams.get('error_description');
  const callbackErrorMsg = urlErrorDesc
    ? getAuthErrorMessage({ message: urlErrorDesc, code: urlErrorCode || undefined })
    : urlError
      ? `Erro de autenticação: ${urlError}`
      : null;

  useEffect(() => {
    if (authLoading || !user) return;
    const target = user.email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL ? '/master' : from;
    navigate(target, { replace: true });
  }, [authLoading, user, navigate, from]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) throw error;
      const loggedEmail = data.user?.email ?? cleanEmail;
      const target = loggedEmail.trim().toLowerCase() === SUPER_ADMIN_EMAIL ? '/master' : from;
      navigate(target, { replace: true });
    } catch (err: any) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-black px-4 py-3">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.16),transparent_45%),radial-gradient(ellipse_at_80%_80%,rgba(59,130,246,0.10),transparent_45%),radial-gradient(ellipse_at_bottom,rgba(5,150,105,0.10),transparent_50%)]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[140px]" />
      <div className="pointer-events-none absolute -top-24 right-[-6rem] h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-zinc-800/90 bg-zinc-950/90 p-5 shadow-[0_30px_90px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.03)] backdrop-blur-md sm:p-7">
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-emerald-500/[0.07] to-transparent" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />

        <div className="relative">
          <button
            type="button"
            onClick={() => navigate('/landing')}
            className="mb-4 inline-flex min-h-[36px] items-center gap-2 rounded-xl px-2.5 text-sm font-semibold text-zinc-400 transition-colors hover:bg-white/5 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-400/10 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.22)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm sm:text-base font-extrabold uppercase tracking-widest text-[#00F57A] leading-none">
                FUTCRM
              </span>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl leading-tight">
                Acessar Conta
              </h1>
            </div>
          </div>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-zinc-400">
            Entre para gerenciar o seu racha.
          </p>
        </div>

        {(error || callbackErrorMsg) && (
          <div className="relative mt-4 flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <p className="text-xs sm:text-sm font-medium leading-relaxed text-red-300">{error || callbackErrorMsg}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="relative mt-5 space-y-3.5">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-zinc-300">
              E-mail
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-zinc-500" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="h-11 sm:h-12 w-full rounded-2xl border border-zinc-800 bg-zinc-900/90 pl-12 pr-4 text-base text-zinc-100 placeholder:text-zinc-500 outline-none transition-all hover:border-zinc-700 focus:border-emerald-400 focus:bg-zinc-900 focus:ring-2 focus:ring-emerald-500/20 focus:shadow-[0_0_0_1px_rgba(16,185,129,0.25)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-zinc-300">
              Senha
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-zinc-500" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 sm:h-12 w-full rounded-2xl border border-zinc-800 bg-zinc-900/90 pl-12 pr-12 text-base text-zinc-100 placeholder:text-zinc-500 outline-none transition-all hover:border-zinc-700 focus:border-emerald-400 focus:bg-zinc-900 focus:ring-2 focus:ring-emerald-500/20 focus:shadow-[0_0_0_1px_rgba(16,185,129,0.25)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
              >
                {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex min-h-[48px] sm:min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-emerald-300/40 bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-400 text-base font-extrabold uppercase tracking-[0.12em] text-zinc-950 shadow-[0_0_24px_rgba(16,185,129,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:from-emerald-400 hover:to-emerald-300 hover:shadow-[0_0_36px_rgba(16,185,129,0.58)] focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 focus:ring-offset-black active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
          >
            {loading ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
                <span>Entrando...</span>
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" strokeWidth={2.5} />
                Entrar
              </>
            )}
          </button>
        </form>

        <div className="relative mt-5 border-t border-zinc-800/80 pt-4 text-center">
          <p className="text-sm text-zinc-400">
            Não tem uma conta?{' '}
            <Link
              to="/register"
              className="font-extrabold text-emerald-300 underline-offset-4 transition-colors hover:text-emerald-200 hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            >
              Cadastre-se
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
