import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Crown, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { getAuthErrorMessage } from '../utils/authErrors';
import { formatFullName, formatPhoneBR, phoneToE164 } from '../utils/registration';
import { GAME_FORMAT_OPTIONS } from '../utils/gameFormat';
import { PLAN_CONFIG } from '../config/planConfig';
import type { MatchFormat } from '../types';

type VerificationMethod = 'email' | 'sms';

const Register: React.FC = () => {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [method, setMethod] = useState<VerificationMethod>('email');
  const [gameFormat, setGameFormat] = useState<MatchFormat | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);

  const navigate = useNavigate();
  const { user } = useAuth();

  React.useEffect(() => {
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  React.useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (resendCountdown > 0) {
      timer = setInterval(() => setResendCountdown((prev) => prev - 1), 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [resendCountdown]);

  const validateStep1 = () => {
    if (!name.trim()) return 'Por favor, informe seu nome completo.';
    if (!organizationName.trim()) return 'Por favor, informe o nome do seu time/racha.';
    if (!gameFormat) return 'Selecione a modalidade de futebol do seu racha.';
    return null;
  };

  const validateStep2 = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Informe um e-mail válido.';
    if (!phoneToE164(phone)) return 'Informe o celular com DDD (11 dígitos).';
    if (password.length < 6) return 'A senha deve ter no mínimo 6 caracteres.';
    if (password !== confirmPassword) return 'As senhas não coincidem.';
    return null;
  };

  const handleNextStep = () => {
    const step1Error = validateStep1();
    if (step1Error) {
      setError(step1Error);
      return;
    }
    setName(formatFullName(name));
    setError(null);
    setStep(2);
  };

  const handleBackStep = () => {
    setError(null);
    setStep(1);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (step === 1) {
      handleNextStep();
      return;
    }

    const step1Error = validateStep1();
    if (step1Error) {
      setStep(1);
      setError(step1Error);
      return;
    }

    const step2Error = validateStep2();
    if (step2Error) {
      setError(step2Error);
      return;
    }

    setLoading(true);
    const fullName = formatFullName(name);
    const e164 = phoneToE164(phone)!;
    setName(fullName);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        phone: e164,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName,
            organization_name: organizationName.trim(),
            selected_plan: PLAN_CONFIG.id,
            selected_game_format: gameFormat,
            phone_e164: e164,
            verification_method: method,
          },
        },
      });

      if (signUpError) {
        setError(getAuthErrorMessage(signUpError));
        setLoading(false);
        return;
      }
      if (!data?.user) {
        setError('Ocorreu um erro ao criar a conta. Por favor, tente novamente.');
        setLoading(false);
        return;
      }
      if (data.user.identities && data.user.identities.length === 0) {
        setError('Este e-mail já está em uso. Se for seu, tente fazer login.');
        setLoading(false);
        return;
      }

      if (method === 'sms') {
        navigate('/verify-phone', {
          replace: true,
          state: { signup: true, userId: data.user.id, email: email.trim().toLowerCase(), phone: e164, password },
        });
        return;
      }

      if (data.session) {
        navigate('/auth/callback', { replace: true });
        return;
      }

      setSuccess(true);
      setLoading(false);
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
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (resendError) throw resendError;
      setResendMessage('E-mail de confirmação reenviado com sucesso!');
      setResendCountdown(60);
    } catch (err: any) {
      const errMsg = err?.message?.toLowerCase() || '';
      if (errMsg.includes('security purposes') || errMsg.includes('rate limit') || err?.status === 429) {
        const match = err?.message?.match(/after (\d+) seconds/);
        const seconds = match ? parseInt(match[1], 10) : 60;
        setResendCountdown(seconds);
        setResendMessage(`Aguarde ${seconds} segundos para reenviar o e-mail.`);
      } else {
        setResendMessage(getAuthErrorMessage(err));
      }
    } finally {
      setResendLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-dvh w-full bg-[#050508] flex flex-col justify-center items-center px-4 py-3 text-white relative overflow-hidden font-sans">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="w-full max-w-md relative z-10 text-center">
          <div className="bg-slate-950/90 py-7 px-5 shadow-2xl rounded-2xl border border-slate-800">
            <h2 className="text-xl sm:text-2xl font-black text-emerald-400 mb-2 uppercase tracking-tight">
              Confirme seu e-mail
            </h2>
            <p className="text-slate-300 text-sm mb-4 leading-relaxed text-center">
              Enviamos um link de confirmação para:<br />
              <strong className="text-white break-all">{email}</strong>
            </p>
            <p className="text-slate-400 text-xs mb-5">
              Clique em <strong className="text-white">CONFIRMAR MINHA CONTA</strong> no e-mail para ativar seus {PLAN_CONFIG.freeTrialDays} dias grátis.
            </p>
            {resendMessage && (
              <div className="mb-4 bg-primary/10 border border-primary/20 text-slate-300 p-2.5 rounded-lg text-xs text-center">
                {resendMessage}
              </div>
            )}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/login', { replace: true })}
                className="w-full py-3 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Já confirmei — continuar
              </button>
              <button
                type="button"
                onClick={handleResendEmail}
                disabled={resendLoading || resendCountdown > 0}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition-colors border border-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {resendLoading ? 'Reenviando...' : resendCountdown > 0 ? `REENVIAR EM ${resendCountdown}s` : 'Reenviar E-mail'}
              </button>
              <Link to="/login" className="inline-block w-full py-3 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider">
                Voltar para Entrar
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full flex flex-col justify-center items-center px-4 py-3 overflow-hidden text-white relative bg-dark-950 font-sans">
      {/* Glow de fundo */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[15%] right-[-10%] w-[50%] h-[50%] rounded-full bg-neon-green/10 blur-[140px] mix-blend-screen" />
        <div className="absolute bottom-[10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-neon-cyan/10 blur-[120px] mix-blend-screen" />
      </div>

      <div className="w-full max-w-md relative z-10 flex flex-col items-center">
        {/* Cabeçalho compacto + Indicador de Progresso */}
        <div className="w-full mb-3">
          <div className="text-center mb-2.5">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
              Criar sua conta
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {PLAN_CONFIG.freeTrialDays} dias grátis • sem cartão
            </p>
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5 px-0.5">
            <span className="text-[#00F57A] uppercase tracking-wider font-extrabold">
              Passo {step} de 2
            </span>
            <span className="text-slate-400">
              {step === 1 ? 'Dados do Racha' : 'Acesso e Confirmação'}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full bg-[#00F57A] shadow-[0_0_10px_rgba(0,245,122,0.5)] transition-all duration-300 ${
                step === 1 ? 'w-1/2' : 'w-full'
              }`}
            />
          </div>
        </div>

        {/* Card do Formulário */}
        <div className="w-full bg-dark-900/75 backdrop-blur-xl p-4 sm:p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.4)] rounded-2xl border border-white/10 relative">
          <form className="space-y-3" onSubmit={handleRegister}>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-2 rounded-xl text-xs font-medium text-center">
                {error}
              </div>
            )}

            {step === 1 ? (
              <>
                <div>
                  <label htmlFor="register-name" className="block text-xs font-semibold text-gray-300 mb-1">
                    Nome completo
                  </label>
                  <input
                    id="register-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => setName(formatFullName(name))}
                    className="block w-full h-11 rounded-xl border border-white/10 bg-dark-800/60 px-3 text-white placeholder-gray-500 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-sm outline-none transition"
                    placeholder="João da Silva"
                  />
                </div>

                <div>
                  <label htmlFor="register-org" className="block text-xs font-semibold text-gray-300 mb-1">
                    Nome do Time / Racha
                  </label>
                  <input
                    id="register-org"
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    className="block w-full h-11 rounded-xl border border-white/10 bg-dark-800/60 px-3 text-white placeholder-gray-500 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-sm outline-none transition"
                    placeholder="Ex: Tabelinha FC"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <label className="block text-xs font-semibold text-gray-300">
                      Modalidade de Futebol <span className="text-[#00F57A]">*</span>
                    </label>
                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-md">
                      Escolha permanente
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {GAME_FORMAT_OPTIONS.map((opt) => {
                      const selected = gameFormat === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setGameFormat(opt.id);
                            if (error) setError(null);
                          }}
                          aria-pressed={selected}
                          className={`min-h-[54px] rounded-xl border px-2 py-2 text-center transition cursor-pointer ${
                            selected
                              ? 'border-[#00F57A] bg-[#00F57A]/10 text-[#00F57A] ring-1 ring-[#00F57A]/40'
                              : 'border-white/10 bg-dark-800/50 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <span className="block text-sm font-black uppercase tracking-wider">{opt.title}</span>
                          <span className="block text-[9px] text-slate-400 mt-0.5 leading-tight">{opt.subtitle}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1.5 leading-snug">
                    A modalidade fica travada após a criação do racha e não poderá ser alterada.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNextStep}
                  className="mt-1 flex w-full h-11 justify-center items-center gap-2 rounded-xl bg-[#00F57A] px-4 text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(0,245,122,0.3)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>PRÓXIMO</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="register-email" className="block text-xs font-semibold text-gray-300 mb-1">
                    E-mail
                  </label>
                  <input
                    id="register-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full h-10 rounded-xl border border-white/10 bg-dark-800/60 px-3 text-white placeholder-gray-500 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-sm outline-none transition"
                    placeholder="seu@email.com"
                    style={{ colorScheme: 'dark' }}
                  />
                </div>

                <div>
                  <label htmlFor="register-phone" className="block text-xs font-semibold text-gray-300 mb-1">
                    Celular com DDD
                  </label>
                  <input
                    id="register-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                    className="block w-full h-10 rounded-xl border border-white/10 bg-dark-800/60 px-3 text-white placeholder-gray-500 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-sm outline-none transition"
                    placeholder="(82) 99999-9999"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="register-password" className="block text-xs font-semibold text-gray-300 mb-1">
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        id="register-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="block w-full h-10 rounded-xl border border-white/10 bg-dark-800/60 pl-3 pr-9 text-white placeholder-gray-500 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-sm outline-none transition"
                        placeholder="••••••••"
                        style={{ colorScheme: 'dark' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="register-confirm" className="block text-xs font-semibold text-gray-300 mb-1">
                      Confirmar Senha
                    </label>
                    <div className="relative">
                      <input
                        id="register-confirm"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="block w-full h-10 rounded-xl border border-white/10 bg-dark-800/60 pl-3 pr-9 text-white placeholder-gray-500 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-sm outline-none transition"
                        placeholder="••••••••"
                        style={{ colorScheme: 'dark' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={showConfirmPassword ? 'Ocultar confirmação' : 'Mostrar confirmação'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Como deseja confirmar sua conta?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMethod('email')}
                      className={`h-10 rounded-xl border px-2 text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                        method === 'email'
                          ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200'
                          : 'border-white/10 bg-dark-800/50 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      CONFIRMAR POR E-MAIL
                    </button>
                    <button
                      type="button"
                      onClick={() => setMethod('sms')}
                      className={`h-10 rounded-xl border px-2 text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                        method === 'sms'
                          ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200'
                          : 'border-white/10 bg-dark-800/50 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      CONFIRMAR POR SMS
                    </button>
                  </div>
                </div>

                {/* Box compacto do Plano selecionado */}
                <div className="p-2.5 bg-dark-800/80 rounded-xl border border-amber-500/25 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                      <Crown className="w-4 h-4 text-amber-400" strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold uppercase text-amber-400 text-[11px] leading-tight truncate">
                        PLANO PREMIUM
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {PLAN_CONFIG.formattedPrice}{PLAN_CONFIG.periodLabel}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 font-bold rounded-md uppercase tracking-wider text-[9px]">
                    {PLAN_CONFIG.freeTrialBadge}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full h-11 justify-center items-center gap-2 rounded-xl bg-[#00F57A] px-4 text-xs sm:text-sm font-extrabold text-black shadow-[0_0_20px_rgba(0,245,122,0.3)] hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? 'Processando...' : 'Criar conta e começar teste grátis'}
                </button>

                <button
                  type="button"
                  onClick={handleBackStep}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar</span>
                </button>
              </>
            )}
          </form>

          {step === 1 && (
            <div className="mt-4 pt-3 border-t border-white/10 text-center">
              <span className="text-xs sm:text-sm text-gray-400">Já possui cadastro? </span>
              <Link
                to="/login"
                className="text-xs sm:text-sm font-bold text-[#00F57A] hover:brightness-110 transition-colors underline-offset-4 hover:underline"
              >
                Fazer login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;
