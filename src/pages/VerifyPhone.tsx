import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ShieldCheck, CheckCircle, AlertCircle } from 'lucide-react';
import { getAuthErrorMessage } from '../utils/authErrors';

const VerifyPhone: React.FC = () => {
  const [step, setStep] = useState<1 | 2>(1);
  const [phoneInput, setPhoneInput] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is logged in
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login', { replace: true });
        return;
      }
      if (user.phone_confirmed_at) {
        navigate('/auth/callback', { replace: true });
      }
    };
    checkUser();
  }, [navigate]);

  useEffect(() => {
    let timer: any;
    if (resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCountdown]);

  const handlePhoneMask = (val: string) => {
    let v = val.replace(/\D/g, '');
    if (v.length > 11) v = v.slice(0, 11);
    if (v.length > 2) {
      v = `(${v.substring(0, 2)}) ${v.substring(2)}`;
    }
    if (v.length > 9) {
      v = `${v.substring(0, 10)}-${v.substring(10)}`;
    }
    setPhoneInput(v);
  };

  const getE164Phone = (val: string) => {
    const digits = val.replace(/\D/g, '');
    if (digits.length === 11) {
      return `+55${digits}`;
    }
    return null;
  };

  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const e164 = getE164Phone(phoneInput);
    if (!e164) {
      setError('Formato inválido. Use (DD) 9XXXX-XXXX');
      setLoading(false);
      return;
    }

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        phone: e164
      });

      if (updateError) throw updateError;
      
      setStep(2);
      setResendCountdown(60);
    } catch (err: any) {
      console.error(err);
      setError(getAuthErrorMessage(err) || 'Erro ao enviar SMS. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (otp.length < 6) {
      setError('O código deve ter 6 dígitos.');
      setLoading(false);
      return;
    }

    const e164 = getE164Phone(phoneInput);
    if (!e164) {
      setError('Número de celular perdido. Recarregue a página.');
      setLoading(false);
      return;
    }

    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone: e164,
        token: otp,
        type: 'phone_change'
      });

      if (verifyError) throw verifyError;

      // Renew session / user to get the latest phone_confirmed_at
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error('Usuário não encontrado');

      if (!user.phone_confirmed_at || user.phone !== e164) {
        throw new Error('Confirmação pendente ou divergente. Tente novamente em instantes.');
      }

      // Chama a RPC para adicionar o telefone validado ao histórico (se cliente antigo)
      try {
        await supabase.rpc('register_verified_trial_phone');
      } catch (rpcError) {
        // Log interno sem interromper fluxo do front (segurança fail-closed no backend)
        console.error('Falha não crítica no registro antifraude local:', rpcError);
      }

      setSuccessMsg('Celular confirmado com sucesso!');
      
      // Delay to show success message before redirect
      setTimeout(() => {
        navigate('/auth/callback', { replace: true });
      }, 1500);
      
    } catch (err: any) {
      console.error(err);
      setError(getAuthErrorMessage(err) || 'Código inválido ou expirado.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCountdown > 0) return;
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const e164 = getE164Phone(phoneInput);
    if (!e164) return;

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'phone_change',
        phone: e164
      });

      if (resendError) throw resendError;
      
      setSuccessMsg('Novo código enviado por SMS.');
      setResendCountdown(60);
    } catch (err: any) {
      console.error(err);
      setError(getAuthErrorMessage(err) || 'Erro ao reenviar SMS.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center p-6 text-white font-sans overflow-hidden relative">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
      
      <div className="max-w-md w-full bg-slate-950 border border-slate-800 p-8 rounded-2xl shadow-2xl relative z-10">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto mb-6">
          <ShieldCheck className="w-8 h-8" />
        </div>
        
        {step === 1 ? (
          <>
            <h2 className="text-2xl font-black text-center mb-2 uppercase tracking-tight text-emerald-400">
              Confirme seu celular
            </h2>
            <p className="text-sm text-slate-300 mb-6 text-center leading-relaxed">
              Para liberar seu período gratuito, confirme um número de celular válido.
            </p>

            <form onSubmit={handleSendSms} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm text-center flex items-center justify-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Celular</label>
                <div className="relative flex">
                  <div className="flex-shrink-0 inline-flex items-center px-4 py-2.5 rounded-l-xl border border-r-0 border-white/10 bg-dark-800/80 text-sm font-medium text-slate-400">
                    +55 Brasil
                  </div>
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => handlePhoneMask(e.target.value)}
                    placeholder="(82) 99999-9999"
                    className="block w-full rounded-none rounded-r-xl border border-white/10 bg-dark-800/50 py-2.5 px-3 text-white placeholder-slate-600 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan focus:bg-dark-800 transition-all text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || phoneInput.length < 14}
                className="w-full mt-4 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? 'Processando...' : 'ENVIAR CÓDIGO'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-black text-center mb-2 uppercase tracking-tight text-emerald-400">
              Digite o código recebido por SMS
            </h2>
            <p className="text-sm text-slate-300 mb-6 text-center leading-relaxed">
              Enviamos um código para o número <span className="font-bold text-white">{phoneInput}</span>
            </p>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm text-center flex items-center justify-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-lg text-sm text-center flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="block w-full text-center tracking-widest text-2xl font-mono rounded-xl border border-white/10 bg-dark-800/50 py-3 px-3 text-white placeholder-slate-700 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan focus:bg-dark-800 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length < 6 || !!successMsg}
                className="w-full mt-2 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? 'Verificando...' : 'CONFIRMAR CÓDIGO'}
              </button>
            </form>

            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleResend}
                disabled={loading || resendCountdown > 0 || !!successMsg}
                className="text-sm text-slate-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {resendCountdown > 0 
                  ? `Aguarde ${resendCountdown}s para reenviar` 
                  : 'REENVIAR CÓDIGO'}
              </button>
              
              <button
                type="button"
                onClick={() => {
                  setOtp('');
                  setError(null);
                  setSuccessMsg(null);
                  setStep(1);
                }}
                disabled={loading || !!successMsg}
                className="text-xs text-slate-500 hover:text-slate-300 transition-colors underline"
              >
                Trocar número de celular
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyPhone;
