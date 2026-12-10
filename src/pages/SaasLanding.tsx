import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';
import { PLAN_CONFIG } from '../config/planConfig';
import {
  Check,
  CheckCircle2,
  Crown,
  Zap,
  RefreshCw,
  ArrowLeft,
  LogIn,
  ChevronRight,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';

const TacticalPitchLines: React.FC = () => (
  <svg
    viewBox="0 0 420 840"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    className="opacity-[0.03] pointer-events-none absolute inset-0 w-full h-full"
  >
    <g stroke="#00F0FF" strokeWidth="1.2">
      {/* Campo externo */}
      <rect x="24" y="24" width="372" height="792" rx="4" />
      {/* Linha do meio-campo */}
      <line x1="24" y1="420" x2="396" y2="420" />
      {/* Círculo central */}
      <circle cx="210" cy="420" r="64" />
      <circle cx="210" cy="420" r="3" fill="#00F0FF" />
      {/* Grande área superior */}
      <rect x="96" y="24" width="228" height="118" />
      {/* Pequena área superior */}
      <rect x="148" y="24" width="124" height="46" />
      {/* Meia-lua superior */}
      <path d="M164 142 A54 54 0 0 0 256 142" />
      {/* Grande área inferior */}
      <rect x="96" y="698" width="228" height="118" />
      {/* Pequena área inferior */}
      <rect x="148" y="770" width="124" height="46" />
      {/* Meia-lua inferior */}
      <path d="M164 698 A54 54 0 0 1 256 698" />
      {/* Escanteios */}
      <path d="M24 44 A20 20 0 0 0 44 24" />
      <path d="M376 24 A20 20 0 0 0 396 44" />
      <path d="M24 796 A20 20 0 0 1 44 816" />
      <path d="M376 816 A20 20 0 0 1 396 796" />
    </g>
  </svg>
);

const FutbolShield: React.FC<{ className?: string }> = ({ className = 'w-16 h-[72px] sm:w-[76px] sm:h-[86px]' }) => (
  <svg
    viewBox="0 0 96 108"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="shield-border" x1="12" y1="6" x2="84" y2="100" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00F0FF" />
        <stop offset="55%" stopColor="#22D3EE" />
        <stop offset="100%" stopColor="#10B981" />
      </linearGradient>
      <linearGradient id="shield-bg" x1="48" y1="6" x2="48" y2="102" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0D2230" stopOpacity="0.92" />
        <stop offset="100%" stopColor="#040B12" stopOpacity="0.96" />
      </linearGradient>
      <linearGradient id="bar-emerald" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#00F57A" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#059669" stopOpacity="0.25" />
      </linearGradient>
      <linearGradient id="bar-cyan" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#00F0FF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#0284C7" stopOpacity="0.25" />
      </linearGradient>
      <radialGradient id="ball-glow" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.35" />
        <stop offset="70%" stopColor="#0E2A38" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#041018" stopOpacity="1" />
      </radialGradient>
    </defs>

    {/* Escudo geométrico externo */}
    <path
      d="M48 4L10 20V52C10 76 26.5 94.5 48 103C69.5 94.5 86 76 86 52V20L48 4Z"
      fill="url(#shield-bg)"
      stroke="url(#shield-border)"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Filete interno luminoso */}
    <path
      d="M48 10L16 23.8V52C16 72.5 30 88.2 48 96C66 88.2 80 72.5 80 52V23.8L48 10Z"
      stroke="rgba(0,240,255,0.22)"
      strokeWidth="1"
      fill="none"
    />

    {/* Barras de analítica esportiva na base do escudo */}
    <rect x="21" y="61" width="6.5" height="19" rx="2" fill="url(#bar-emerald)" />
    <rect x="30" y="53" width="6.5" height="27" rx="2" fill="url(#bar-emerald)" />
    <rect x="59.5" y="53" width="6.5" height="27" rx="2" fill="url(#bar-cyan)" />
    <rect x="68.5" y="61" width="6.5" height="19" rx="2" fill="url(#bar-cyan)" />
    {/* Mini barras centrais abaixo da bola */}
    <rect x="39.5" y="69" width="5.5" height="14" rx="1.8" fill="url(#bar-emerald)" opacity="0.7" />
    <rect x="51" y="69" width="5.5" height="14" rx="1.8" fill="url(#bar-cyan)" opacity="0.7" />

    {/* Linhas de velocidade / dados */}
    <line x1="20" y1="32" x2="30" y2="38" stroke="rgba(0,240,255,0.35)" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="76" y1="32" x2="66" y2="38" stroke="rgba(0,240,255,0.35)" strokeWidth="1.2" strokeLinecap="round" />

    {/* Bola de futebol integrada ao centro do emblema */}
    <circle cx="48" cy="46" r="20.5" fill="url(#ball-glow)" stroke="#67E8F9" strokeWidth="1.8" />
    {/* Pentágono central */}
    <polygon
      points="48,37.5 55.6,43 52.7,52 43.3,52 40.4,43"
      fill="rgba(0,240,255,0.28)"
      stroke="#A5F3FC"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    {/* Costuras geométricas dos gomos */}
    <line x1="48" y1="37.5" x2="48" y2="29" stroke="#67E8F9" strokeWidth="1.25" />
    <line x1="55.6" y1="43" x2="64" y2="39.5" stroke="#67E8F9" strokeWidth="1.25" />
    <line x1="52.7" y1="52" x2="58.5" y2="59.5" stroke="#67E8F9" strokeWidth="1.25" />
    <line x1="43.3" y1="52" x2="37.5" y2="59.5" stroke="#67E8F9" strokeWidth="1.25" />
    <line x1="40.4" y1="43" x2="32" y2="39.5" stroke="#67E8F9" strokeWidth="1.25" />
    {/* Gomos periféricos */}
    <path d="M41.5 26.8 L48 29 L54.5 26.8" stroke="#67E8F9" strokeWidth="1.15" strokeLinecap="round" fill="none" />
    <path d="M64 39.5 L67.6 46.2" stroke="#67E8F9" strokeWidth="1.15" strokeLinecap="round" />
    <path d="M32 39.5 L28.4 46.2" stroke="#67E8F9" strokeWidth="1.15" strokeLinecap="round" />
    <path d="M58.5 59.5 L52 65.5" stroke="#67E8F9" strokeWidth="1.15" strokeLinecap="round" />
    <path d="M37.5 59.5 L44 65.5" stroke="#67E8F9" strokeWidth="1.15" strokeLinecap="round" />
  </svg>
);

const SaasLanding: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { currentOrganization, isSubscriptionActive } = useOrganization();

  const [showPlans, setShowPlans] = useState(() => location.state?.showPlans === true);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const handleRegister = () => {
    navigate('/register', { state: { plan: 'premium' } });
  };

  const handleCheckout = async () => {
    if (!currentOrganization) return;
    setLoadingCheckout(true);
    setCheckoutError(null);
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.access_token) throw new Error('Não autenticado');
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-session`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ organizationId: currentOrganization.id, plan: 'premium' }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      if (data.url) window.location.assign(data.url);
      else throw new Error('URL de checkout não retornada');
    } catch (err: any) {
      setCheckoutError(err.message || 'Erro ao iniciar checkout.');
    } finally {
      setLoadingCheckout(false);
    }
  };

  if (showPlans) {
    return (
      <div className="min-h-dvh w-full flex flex-col justify-center items-center px-4 py-3 bg-[#050508] relative overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-72 h-72 bg-yellow-500/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="text-center mb-4 relative z-10 max-w-md w-full">
          <h2 className="text-base sm:text-xl font-extrabold text-white uppercase tracking-tight whitespace-nowrap">
            Plano Premium para seu Racha
          </h2>
          <p className="text-slate-400 text-[11px] sm:text-xs mt-1 leading-snug">
            Plano único com <span className="text-white font-semibold">{PLAN_CONFIG.freeTrialText}</span> sem compromisso.
          </p>
        </div>

        <div className="max-w-md sm:max-w-lg w-full relative z-10">
          <div className="bg-slate-950/90 border-2 border-yellow-500/40 rounded-3xl p-4 sm:p-6 flex flex-col justify-between transition-all duration-300 shadow-[0_0_30px_rgba(234,179,8,0.1)] relative backdrop-blur-sm">
            <div className="absolute -top-2.5 right-5 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-md">
              Plano Único
            </div>
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                  <Crown className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2.5 py-1 rounded-full">
                  Completo
                </span>
              </div>
              <h3 className="text-lg font-black text-white uppercase tracking-wide leading-tight">
                Plano Premium
              </h3>
              <div className="mt-1.5 mb-1 flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-black text-white leading-none">
                  {PLAN_CONFIG.formattedPrice}
                </span>
                <span className="text-slate-400 text-xs sm:text-sm font-medium">
                  {PLAN_CONFIG.periodLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mb-2 leading-snug">
                Equivale a apenas 1 mensalidade de jogador para gerenciar todo o racha.
              </p>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg mb-3">
                <Zap className="w-3.5 h-3.5" /> {PLAN_CONFIG.freeTrialText}
              </div>
              <ul className="text-xs text-slate-300 space-y-2 py-2.5 border-t border-slate-900">
                {['Gestão Financeira Completa', 'Controle de Mensalistas e Diaristas', 'Sorteio Inteligente de Times', 'Estatísticas Gerais e Histórico de Partidas', 'Jogadores Ilimitados'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </div>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-900">
              {user && isSubscriptionActive ? (
                <button type="button" onClick={() => navigate('/dashboard')} className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-bold py-3 px-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer">
                  ACESSAR PAINEL
                </button>
              ) : user && currentOrganization ? (
                <div className="flex flex-col gap-1.5">
                  <button type="button" onClick={handleCheckout} disabled={loadingCheckout} className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-slate-950 font-black py-3 px-4 rounded-xl transition-all text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-wait">
                    {loadingCheckout ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Crown className="w-4 h-4" />} {loadingCheckout ? 'AGUARDE...' : 'ASSINAR PREMIUM'}
                  </button>
                  {checkoutError && <span className="text-red-400 text-[10px] text-center">{checkoutError}</span>}
                </div>
              ) : (
                <button type="button" onClick={handleRegister} className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-slate-950 font-black py-3 px-4 rounded-xl transition-all text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(234,179,8,0.2)] cursor-pointer flex items-center justify-center gap-2">
                  <Crown className="w-4 h-4" /> COMEÇAR {PLAN_CONFIG.freeTrialBadge}
                </button>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => { if (user) navigate(-1); else setShowPlans(false); }}
          className="mt-3 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-300 hover:text-white py-2 px-4 rounded-xl hover:bg-white/5 transition cursor-pointer relative z-10"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" /> Voltar
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#030508] text-white relative flex flex-col justify-center items-center px-4 py-6 select-none overflow-x-hidden font-sans">
      {/* Padrão sutil de linhas de campo de futebol */}
      <TacticalPitchLines />

      {/* Container central agrupado e compacto */}
      <main className="relative z-10 max-w-md w-full flex flex-col items-center justify-center gap-3">
        {/* 1. TOPO & IDENTIDADE VISUAL (COMPACTO) */}
        <section className="flex flex-col items-center w-full">
          {/* Badge superior */}
          <div className="flex items-center justify-center gap-1.5 bg-white/[0.04] border border-white/[0.08] rounded-full px-3 py-1 text-[10px] tracking-wider font-semibold text-amber-400 uppercase backdrop-blur-sm">
            <Trophy className="w-3 h-3 text-amber-400 shrink-0" strokeWidth={2.2} />
            <span className="truncate">PLATAFORMA OFICIAL DE GESTÃO ESPORTIVA</span>
          </div>

          {/* Escudo centralizado com halo suave atrás */}
          <div className="relative mt-2.5 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-48 h-48 rounded-full bg-gradient-to-tr from-cyan-400 to-emerald-400 blur-[80px] opacity-15"
            />
            <FutbolShield className="relative z-10 w-16 h-[72px] sm:w-[72px] sm:h-[82px] drop-shadow-[0_0_16px_rgba(0,240,255,0.28)]" />
          </div>

          {/* Título FUTCRM */}
          <h1 className="font-extrabold text-3xl tracking-tight text-center mt-1 leading-none uppercase">
            <span className="text-white">FUT</span>
            <span className="text-[#00F57A] drop-shadow-[0_0_14px_rgba(0,245,122,0.3)]">CRM</span>
          </h1>

          {/* Subtítulos colados ao título */}
          <p className="text-xs sm:text-sm font-semibold text-center text-slate-100 mt-1 leading-snug">
            Gestão completa para seu racha, time ou pelada.
          </p>
          <p className="text-[11px] text-center text-slate-400 leading-tight max-w-[270px] mx-auto mt-0.5">
            Organize jogadores, sorteio por potes, caixa e estatísticas.
          </p>
        </section>

        {/* 2. GRID DE RECURSOS (3 COLUNAS COMPACTAS) */}
        <section className="grid grid-cols-3 gap-2 w-full mt-1.5">
          <div className="bg-[#0B0F17]/80 border border-white/[0.06] rounded-xl p-2.5 text-center flex flex-col items-center justify-center gap-1 backdrop-blur-sm">
            <Users className="size-4 text-cyan-400 shrink-0" strokeWidth={2.2} />
            <span className="text-[11px] font-bold text-white leading-tight">
              Sorteio por Potes
            </span>
            <span className="text-[9px] text-slate-400 leading-tight">
              Times equilibrados
            </span>
          </div>

          <div className="bg-[#0B0F17]/80 border border-white/[0.06] rounded-xl p-2.5 text-center flex flex-col items-center justify-center gap-1 backdrop-blur-sm">
            <Trophy className="size-4 text-amber-400 shrink-0" strokeWidth={2.2} />
            <span className="text-[11px] font-bold text-white leading-tight">
              Artilharia &amp; Notas
            </span>
            <span className="text-[9px] text-slate-400 leading-tight">
              Estatísticas em tempo real
            </span>
          </div>

          <div className="bg-[#0B0F17]/80 border border-white/[0.06] rounded-xl p-2.5 text-center flex flex-col items-center justify-center gap-1 backdrop-blur-sm">
            <Wallet className="size-4 text-emerald-400 shrink-0" strokeWidth={2.2} />
            <span className="text-[11px] font-bold text-white leading-tight">
              Caixa do Racha
            </span>
            <span className="text-[9px] text-slate-400 leading-tight">
              Mensalistas e avulsos
            </span>
          </div>
        </section>

        {/* 3. BOTÃO ENTRAR (AÇÃO PRINCIPAL DESTACADA) */}
        <a
          href="/login"
          onClick={(e) => {
            e.preventDefault();
            navigate('/login');
          }}
          className="w-full h-12 rounded-xl bg-[#00F57A] text-black font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,245,122,0.3)] hover:brightness-110 active:scale-[0.98] transition-all mt-1.5 cursor-pointer uppercase"
        >
          <LogIn className="size-4 shrink-0" strokeWidth={2.5} />
          <span>ENTRAR</span>
        </a>

        {/* 4. DIVISOR SUTIL */}
        <div className="flex items-center justify-center gap-2 w-full my-1.5">
          <div className="h-[1px] flex-1 bg-white/[0.08]" />
          <span className="text-[9px] text-slate-500 font-semibold uppercase tracking-widest shrink-0">
            OU CONHEÇA O PLANO PRO
          </span>
          <div className="h-[1px] flex-1 bg-white/[0.08]" />
        </div>

        {/* 5. CARD PREMIUM PLANO PRO */}
        <div className="bg-gradient-to-b from-[#111522] to-[#070A10] border border-amber-500/30 rounded-2xl p-3.5 shadow-[0_0_20px_rgba(245,158,11,0.08)] w-full flex flex-col gap-2.5">
          {/* Topo */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="bg-amber-500/10 border border-amber-500/20 p-1.5 rounded-lg shrink-0 flex items-center justify-center">
                <Crown className="size-4 text-amber-400" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-400 uppercase tracking-wide leading-tight truncate">
                  {PLAN_CONFIG.name}
                </div>
                <span className="inline-block mt-0.5 text-[8px] px-1.5 py-0.5 rounded-md font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 uppercase tracking-wider leading-none">
                  {PLAN_CONFIG.freeTrialBadge}
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-lg font-black text-white leading-none">
                {PLAN_CONFIG.formattedPrice}
              </span>
              <span className="text-[10px] text-slate-400 font-medium ml-0.5">
                {PLAN_CONFIG.periodLabel}
              </span>
            </div>
          </div>

          {/* Benefícios */}
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-[10px] text-slate-300">
            <div className="flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Jogadores ilimitados</span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Link público p/ atletas</span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Caixa e finanças</span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Sorteio inteligente</span>
            </div>
          </div>

          {/* Botão Amarelo CTA */}
          <a
            href="#planos"
            onClick={(e) => {
              e.preventDefault();
              setShowPlans(true);
            }}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-xs tracking-wide flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(245,158,11,0.2)] cursor-pointer uppercase"
          >
            <Crown className="size-4 shrink-0" strokeWidth={2.4} />
            <span>{PLAN_CONFIG.ctaLabel}</span>
            <ChevronRight className="size-4 shrink-0" strokeWidth={2.5} />
          </a>

          {/* Rodapé do card */}
          <p className="text-[9px] text-slate-400 text-center leading-none">
            {PLAN_CONFIG.footerNote}
          </p>
        </div>
      </main>
    </div>
  );
};

export default SaasLanding;
