import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { AlertCircle, CheckCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { getAuthErrorMessage } from '../utils/authErrors';
import { formatPhoneBR, phoneToE164 } from '../utils/registration';

interface SignupState {
  signup?: boolean;
  userId?: string;
  email?: string;
  phone?: string;
  password?: string;
}

const VerifyPhone: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state ?? {}) as SignupState;
  const isSignup = state.signup === true;

  const [phoneInput, setPhoneInput] = useState(state.phone ? formatPhoneBR(state.phone.replace('+55', '')) : '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(isSignup);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);

  const sendSignupCode = useCallback(async () => {
    if (!state.email || !state.phone) {
      setError('Dados de cadastro perdidos. Recarregue a pÃ¡gina e tente novamente.');
      setSending(false);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('send-sms-code', {
        body: { email: state.email, phone: state.phone },
      });
      if (invokeError) throw invokeError;
      if (data?.error) throw new Error(data.error);
      setResendCountdown(60);
      setSuccessMsg('CÃ³digo enviado por SMS. Expira em 5 minutos.');
    } catch (err: any) {
      console.error('[VERIFY_PHONE] Falha ao enviar SMS:', err);
      setError(err?.message || 'NÃ£o foi possÃ­vel enviar o SMS. Tente novamente.');
    } finally {
      setSending(false);
    }
  }, [state.email, state.phone]);

  useEffect(() => {
    if (isSignup) sendSignupCode();

    const checkUser = async () => {
      if (isSignup) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login', { replace: true });
        return;
      }
      if (user.phone_confirmed_at) navigate('/auth/callback', { replace: true });
    };
    checkUser();
  }, [navigate, isSignup, sendSignupCode]);

  useEffect(() => {
    let timer: any;
    if (resendCountdown > 0) {
      timer = setInterval(() => setResendCountdown((prev) => Math.max(0, prev - 1)), 1000);
    }
    return () => clearInterval(timer);
  }, [resendCountdown]);

  const handleVerifySignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 4) {
      setError('Digite os 4 dÃ­gitos recebidos por SMS.');
      return;
    }
    if (!state.userId || !state.email || !state.phone) {
      setError('Dados de cadastro perdidos. Recarregue a pÃ¡gina.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('verify-sms-code', {
        body: { userId: state.userId, email: state.email, phone: state.phone, code: otp },
      });
      if (invokeError) throw invokeError;
      if (data?.error) throw new Error(data.error);
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: state.email,
        password: state.password ?? '',
      });
      if (signInError) throw signInError;
      setSuccessMsg('Celular confirmado com sucesso!');
      setTimeout(() => navigate('/auth/callback', { replace: true }), 800);
    } catch (err: any) {
      console.error('[VERIFY_PHONE] Falha ao validar cÃ³digo:', err);
      setError(err?.message || 'CÃ³digo invÃ¡lido ou expirado.');
      setOtp('');
    } finally {
      setLoading(false);
    }
  };

  const handleLegacySendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    const e164 = phoneToE164(phoneInput);
    if (!e164) {
      setError('Formato invÃ¡lido. Use (DD) 9XXXX-XXXX');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ phone: e164 });
      if (updateError) throw updateError;
      setResendCountdown(60);
      setSuccessMsg('CÃ³digo enviado por SMS.');
    } catch (err: any) {
      console.error(err);
      setError(getAuthErrorMessage(err) || 'Erro ao enviar SMS.');
    } finally {
      setLoading(false);
    }
  };

  const handleLegacyVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const e164 = phoneToE164(phoneInput);
    if (!e164 || otp.length < 6) {
      setError('Informe o celular e o cÃ³digo de 6 dÃ­gitos.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({ phone: e164, token: otp, type: 'phone_change' });
      if (verifyError) throw verifyError;
      setSuccessMsg('Celular confirmado com sucesso!');
      setTimeout(() => navigate('/auth/callback', { replace: true }), 800);
    } catch (err: any) {
      console.error(err);
      setError(getAuthErrorMessage(err) || 'CÃ³digo invÃ¡lido ou expirado.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCountdown > 0) return;
    if (isSignup) {
      await sendSignupCode();
      return;
    }
    const e164 = phoneToE164(phoneInput);
    if (!e164) return;
    setLoading(true);
    try {
      const { error: resendError } = await supabase.auth.resend({ type: 'phone_change', phone: e164 });
      if (resendError) throw resendError;
      setResendCountdown(60);
      setSuccessMsg('Novo cÃ³digo enviado por SMS.');
    } catch (err: any) {
      setError(getAuthErrorMessage(err) || 'NÃ£o foi possÃ­vel reenviar o cÃ³digo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center p-6 text-white font-sans relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="max-w-md w-full bg-slate-950 border border-slate-800 p-8 rounded-2xl shadow-2xl relative z-10">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto mb-6">
          <ShieldCheck className="w-7 h-7" />
        </div>

        <h2 className="text-2xl font-black text-center mb-2 uppercase tracking-tight text-emerald-400">
          {isSignup ? 'Confirme seu celular' : 'Alterar celular'}
        </h2>
        <p className="text-sm text-slate-300 mb-6 text-center leading-relaxed">
          {isSignup
            ? `Enviamos um cÃ³digo de 4 dÃ­gitos para ${state.phone}.`
            : 'Confirme um nÃºmero vÃ¡lido para vincular Ã  sua conta.'}
        </p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm text-center flex items-center justify-center gap-2 mb-4">
            <AlertCircle className="w-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-lg text-sm text-center flex items-center justify-center gap-2 mb-4">
            <CheckCircle className="w-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {isSignup ? (
          <form onSubmit={handleVerifySignup} className="space-y-4">
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="0000"
              className="block w-full text-center tracking-[0.5em] text-2xl font-mono rounded-xl border border-white/10 bg-dark-800/50 py-3 px-3 text-white placeholder-slate-700 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan"
            />
            <button
              type="submit"
              disabled={loading || sending || otp.length !== 4}
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm uppercase tracking-wider disabled:opacity-50"
            >
              {loading ? 'Validando...' : 'CONFIRMAR CÃ“DIGO'}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCountdown > 0 || sending}
              className="w-full text-sm text-slate-400 hover:text-white disabled:opacity-50"
            >
              {resendCountdown > 0 ? `Reenviar em ${resendCountdown}s` : 'REENVIAR CÃ“DIGO'}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => (otp.length >= 6 ? handleLegacyVerify(e) : handleLegacySendSms(e))} className="space-y-4">
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(formatPhoneBR(e.target.value))}
              placeholder="(82) 99999-9999"
              className="block w-full rounded-xl border border-white/10 bg-dark-800/50 py-3 px-3 text-white placeholder-slate-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan"
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="CÃ³digo recebido"
              className="block w-full text-center tracking-[0.3em] rounded-xl border border-white/10 bg-dark-800/50 py-3 px-3 text-white placeholder-slate-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : null}
              {otp.length >= 6 ? 'CONFIRMAR CÃ“DIGO' : 'ENVIAR CÃ“DIGO'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default VerifyPhone;
