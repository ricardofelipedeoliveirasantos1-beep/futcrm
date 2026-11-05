import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';
import {
  Check,
  Star,
  Crown,
  Zap,
  Lock,
  RefreshCw,
  ArrowLeft,
  LogIn,
  ChevronRight
} from 'lucide-react';

const FutbolShield: React.FC = () => (
  <svg
    viewBox="0 0 80 90"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-20 h-22"
  >
    {/* Shield shape */}
    <path
      d="M40 4L8 18V46C8 66 22 82 40 88C58 82 72 66 72 46V18L40 4Z"
      fill="rgba(0,240,255,0.06)"
      stroke="rgba(0,240,255,0.45)"
      strokeWidth="2"
    />
    {/* Football hexagon pattern - center */}
    <polygon
      points="40,30 48,34 48,42 40,46 32,42 32,34"
      fill="none"
      stroke="rgba(0,240,255,0.5)"
      strokeWidth="1.5"
    />
    {/* Football lines connecting to shield edges */}
    <line x1="40" y1="30" x2="40" y2="20" stroke="rgba(0,240,255,0.25)" strokeWidth="1" />
    <line x1="48" y1="34" x2="56" y2="26" stroke="rgba(0,240,255,0.25)" strokeWidth="1" />
    <line x1="48" y1="42" x2="56" y2="50" stroke="rgba(0,240,255,0.25)" strokeWidth="1" />
    <line x1="40" y1="46" x2="40" y2="58" stroke="rgba(0,240,255,0.25)" strokeWidth="1" />
    <line x1="32" y1="42" x2="24" y2="50" stroke="rgba(0,240,255,0.25)" strokeWidth="1" />
    <line x1="32" y1="34" x2="24" y2="26" stroke="rgba(0,240,255,0.25)" strokeWidth="1" />
    {/* Stats bars - left */}
    <rect x="16" y="54" width="5" height="14" rx="1.5" fill="rgba(0,255,136,0.35)" />
    <rect x="23" y="48" width="5" height="20" rx="1.5" fill="rgba(0,255,136,0.5)" />
    {/* Stats bars - right */}
    <rect x="52" y="48" width="5" height="20" rx="1.5" fill="rgba(0,240,255,0.5)" />
    <rect x="59" y="54" width="5" height="14" rx="1.5" fill="rgba(0,240,255,0.35)" />
  </svg>
);

const SaasLanding: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { currentOrganization, isSuperAdmin, simulationMode } = useOrganization();
  
  const [showPlans, setShowPlans] = useState(() => {
    return location.state?.showPlans === true;
  });

  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const highlightPlan = location.state?.highlightPlan;

  const handleRegister = (plan: 'basico' | 'premium') => {
    navigate('/register', { state: { plan } });
  };

  const handleCheckout = async () => {
    if (!currentOrganization) return;
    setLoadingCheckout(true);
    setCheckoutError(null);
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.access_token) throw new Error('Não autenticado');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-session`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.session.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            organizationId: currentOrganization.id,
            plan: 'premium'
          })
        }
      );

      const data = await response.json();
      if (data.error) throw new Error(data.error);
      if (data.url) {
        window.location.assign(data.url);
      } else {
        throw new Error('URL de checkout não retornada');
      }
    } catch (err: any) {
      setCheckoutError(err.message || 'Erro ao iniciar checkout.');
    } finally {
      setLoadingCheckout(false);
    }
  };

  if (showPlans) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#050508] relative overflow-y-auto">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-72 h-72 bg-yellow-500/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="text-center mt-4 mb-8 relative z-10 max-w-2xl">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white uppercase tracking-tight">
            Escolha o Plano Ideal<br className="sm:hidden" /> para seu Racha
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-2">
            Todos os planos contam com <span className="text-white font-semibold">7 dias grátis para testar</span> sem compromisso.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full pb-10 relative z-10">

          {/* PLANO BÁSICO */}
          <div className="bg-slate-950/80 border border-cyan-500/40 hover:border-cyan-400/60 rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 shadow-[0_0_12px_rgba(0,200,255,0.12),0_0_28px_rgba(0,200,255,0.06)] hover:shadow-[0_0_18px_rgba(0,200,255,0.2),0_0_36px_rgba(0,200,255,0.1)] relative backdrop-blur-sm group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Star className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full">
                  Essencial
                </span>
              </div>

              <h3 className="text-xl font-black text-white uppercase tracking-wide mb-1">
                Plano Básico
              </h3>

              <div className="mt-3 mb-2 flex items-baseline gap-1">
                <span className="text-3xl sm:text-4xl font-black text-white">R$ 19,90</span>
                <span className="text-slate-400 text-sm font-medium">/ mês</span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg mb-6">
                <Zap className="w-3.5 h-3.5" /> 7 dias grátis para testar
              </div>

              <ul className="text-xs sm:text-sm text-slate-300 space-y-3 py-2 border-t border-slate-900">
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Gestão de jogadores — Mensalistas e Diaristas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Criação, escalação e histórico de partidas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Sorteio automático e montagem de times</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Registro de gols, assistências e cartões</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Estatísticas dos jogadores</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Top 3 do Ranking Geral</span>
                </li>
                <li className="flex items-center gap-2.5 text-slate-500 mt-2">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Recursos avançados disponíveis no Premium</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-900">
              {(user && currentOrganization?.plan_type === 'basico' && !(isSuperAdmin && simulationMode === 'premium')) || (isSuperAdmin && simulationMode === 'basic') ? (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-bold py-3.5 px-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  ACESSAR PLANO BÁSICO
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRegister('basico')}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 px-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all text-xs uppercase tracking-wider shadow-lg cursor-pointer flex items-center justify-center gap-2"
                >
                  COMEÇAR COM O BÁSICO
                </button>
              )}
            </div>
          </div>

          {/* PLANO PREMIUM */}
          <div className={`bg-slate-950/90 border-2 rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 relative backdrop-blur-sm group ${
            highlightPlan === 'premium'
              ? 'border-yellow-400 shadow-[0_0_40px_rgba(234,179,8,0.25)] ring-2 ring-yellow-400/20'
              : 'border-yellow-500/40 hover:border-yellow-500/70 shadow-[0_0_30px_rgba(234,179,8,0.1)]'
          }`}>
            <div className="absolute -top-3 right-6 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
              Recomendado
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                  <Crown className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1 rounded-full">
                  Completo
                </span>
              </div>

              <h3 className="text-xl font-black text-white uppercase tracking-wide mb-1">
                Plano Premium
              </h3>

              <div className="mt-3 mb-2 flex items-baseline gap-1">
                <span className="text-3xl sm:text-4xl font-black text-white">R$ 29,90</span>
                <span className="text-slate-400 text-sm font-medium">/ mês</span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg mb-6">
                <Zap className="w-3.5 h-3.5" /> 7 dias grátis para testar
              </div>

              <ul className="text-xs sm:text-sm text-slate-300 space-y-3 py-2 border-t border-slate-900">
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span className="font-semibold text-white">Tudo do Plano Básico</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Rankings completos e pódios de desempenho</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Gestão financeira completa</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Mensalidades, diaristas, entradas e despesas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Relatórios avançados</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Mural de avisos</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Link/área para visitantes</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Recursos Premium para integrantes/PWA</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Suporte prioritário via Chamada do ADM</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-900">
              {(user && currentOrganization?.plan_type === 'premium' && !(isSuperAdmin && simulationMode === 'basic')) || (isSuperAdmin && (simulationMode === 'premium' || simulationMode === 'normal')) ? (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-bold py-3.5 px-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  ACESSAR PLANO PREMIUM
                </button>
              ) : (user && currentOrganization?.plan_type === 'basico' && !(isSuperAdmin && simulationMode === 'premium')) || (isSuperAdmin && simulationMode === 'basic') ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={loadingCheckout}
                    className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-slate-950 font-black py-3.5 px-4 rounded-xl transition-all text-[10px] sm:text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-wait"
                  >
                    {loadingCheckout ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Crown className="w-4 h-4" />
                    )}
                    {loadingCheckout ? 'AGUARDE...' : 'FAZER UPGRADE PARA PREMIUM'}
                  </button>
                  {checkoutError && (
                    <span className="text-red-400 text-[10px] text-center">{checkoutError}</span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRegister('premium')}
                  className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-slate-950 font-black py-3.5 px-4 rounded-xl transition-all text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(234,179,8,0.2)] hover:shadow-[0_0_25px_rgba(234,179,8,0.35)] cursor-pointer flex items-center justify-center gap-2"
                >
                  <Crown className="w-4 h-4" /> ASSINAR PREMIUM
                </button>
              )}
            </div>
          </div>

        </div>

        <button
          type="button"
          onClick={() => {
            if (user) {
              navigate(-1); // Back to previous page in app
            } else {
              setShowPlans(false);
            }
          }}
          className="text-slate-400 text-xs sm:text-sm hover:text-white transition flex items-center gap-2 cursor-pointer mb-8 relative z-10"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 sm:px-6 bg-[#030308] relative overflow-hidden font-sans">
      {/* Background glow effects */}
      <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[340px] h-[340px] bg-neon-cyan/[0.04] rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[10%] left-1/2 -translate-x-1/2 w-[260px] h-[260px] bg-emerald-500/[0.03] rounded-full blur-[120px] pointer-events-none" />

      {/* Main Content */}
      <div className="w-full max-w-[380px] relative z-10 flex flex-col items-center">

        {/* Logo / Symbol */}
        <div className="mb-5 relative">
          <div className="absolute inset-0 bg-neon-cyan/[0.06] rounded-full blur-[40px] scale-150 pointer-events-none" />
          <FutbolShield />
        </div>

        {/* Brand Title */}
        <h1 className="text-[42px] sm:text-[50px] leading-none font-black text-white uppercase tracking-[0.04em] mb-4 text-center">
          FUT<span className="text-neon-cyan neon-text-cyan">CRM</span>
        </h1>

        {/* Slogan */}
        <p className="text-white text-[15px] sm:text-[17px] font-semibold text-center mb-2 leading-snug">
          Gestão completa para seu racha, time ou pelada.
        </p>

        {/* Description */}
        <p className="text-slate-400 text-[13px] sm:text-[14px] text-center leading-relaxed max-w-[300px] mb-10">
          Organize jogadores, partidas, estatísticas e muito mais em um só lugar.
        </p>

        {/* ENTRAR — Primary CTA */}
        <a
          href="/login"
          className="flex items-center justify-center gap-2.5 w-full h-[56px] rounded-2xl bg-neon-green text-[#050508] font-black text-[15px] sm:text-[16px] uppercase tracking-wider shadow-[0_0_24px_rgba(0,255,136,0.22)] hover:shadow-[0_0_36px_rgba(0,255,136,0.38)] hover:brightness-110 transition-all duration-200 active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-neon-green/50 focus:ring-offset-2 focus:ring-offset-[#030308] mb-4"
        >
          <LogIn className="w-5 h-5" strokeWidth={2.5} />
          ENTRAR
        </a>

        {/* VER PLANOS — Premium Card CTA */}
        <a
          href="#planos"
          onClick={(e) => { e.preventDefault(); setShowPlans(true); }}
          className="flex items-center justify-between w-full py-4 px-5 rounded-2xl bg-[#0a0a14] border border-yellow-500/25 hover:border-yellow-500/50 hover:shadow-[0_0_24px_rgba(255,215,0,0.08)] transition-all duration-200 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-yellow-500/30 focus:ring-offset-2 focus:ring-offset-[#030308]"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
              <Crown className="w-5 h-5 text-yellow-500" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col">
              <span className="text-yellow-500 font-black text-[16px] sm:text-[17px] uppercase tracking-wide leading-tight">
                VER PLANOS
              </span>
              <span className="text-slate-400 text-[12px] sm:text-[13px] leading-tight mt-0.5">
                Básico e Premium • 7 dias grátis
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-yellow-500/60 shrink-0" />
        </a>

      </div>
    </div>
  );
};

export default SaasLanding;
