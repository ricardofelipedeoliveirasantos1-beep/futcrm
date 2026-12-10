import React from 'react';
import { Check, Crown } from 'lucide-react';

const BENEFITS = [
  'Gestão Financeira Completa',
  'Controle de Mensalistas e Diaristas',
  'Sorteio Inteligente de Times',
  'Estatísticas e Histórico de Partidas',
  'Ranking e Desempenho',
  'Jogadores Ilimitados',
] as const;

type PricingScreenProps = {
  onCtaClick?: () => void;
  ctaLabel?: string;
  ctaDisabled?: boolean;
};

const FutcrmEmblem: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="emblem-stroke" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
        <stop stopColor="#7DF9E6" />
        <stop offset="1" stopColor="#1FBF9A" />
      </linearGradient>
      <linearGradient id="emblem-gold" x1="60" y1="18" x2="60" y2="102" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F7D774" />
        <stop offset="1" stopColor="#C89A2B" />
      </linearGradient>
      <filter id="emblem-glow" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
        <feGaussianBlur stdDeviation="1.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <path
      d="M60 10L18 28V58C18 82 36 100 60 110C84 100 102 82 102 58V28L60 10Z"
      stroke="url(#emblem-gold)"
      strokeWidth="1.5"
      fill="rgba(10,18,22,0.55)"
    />
    <path
      d="M60 16L24 32V58C24 78 39 93 60 102C81 93 96 78 96 58V32L60 16Z"
      stroke="url(#emblem-stroke)"
      strokeWidth="1"
      opacity="0.55"
      fill="none"
    />

    <g filter="url(#emblem-glow)">
      <circle cx="78" cy="44" r="7.5" stroke="#7DF9E6" strokeWidth="1.4" />
      <circle cx="78" cy="44" r="2" fill="#7DF9E6" fillOpacity="0.9" />
      <path d="M78 36.5V39M78 49V51.5M70.5 44H73M83 44H85.5M72.8 38.8L74.6 40.6M81.4 47.4L83.2 49.2M83.2 38.8L81.4 40.6M74.6 47.4L72.8 49.2" stroke="#7DF9E6" strokeWidth="0.9" strokeLinecap="round" />

      <path
        d="M38 84L50 70L46 58L56 52L66 58L60 72L72 78"
        stroke="url(#emblem-stroke)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="55" cy="34" r="5.5" stroke="#7DF9E6" strokeWidth="1.6" />
      <path d="M55 39.5L56 51L66 57" stroke="#7DF9E6" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M56 45L46 50" stroke="#7DF9E6" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M50 70L42 62" stroke="#7DF9E6" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M60 72L52 82" stroke="#7DF9E6" strokeWidth="1.6" strokeLinecap="round" />
    </g>

    <path d="M30 92H90" stroke="url(#emblem-gold)" strokeWidth="0.8" opacity="0.7" />
  </svg>
);

const TacticalBackground: React.FC = () => (
  <svg
    className="pointer-events-none absolute inset-0 h-full w-full"
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <pattern id="grid" width="120" height="120" patternUnits="userSpaceOnUse">
        <path d="M120 0H0V120" fill="none" stroke="rgba(120,170,160,0.035)" strokeWidth="1" />
      </pattern>
    </defs>
    <rect width="1600" height="900" fill="url(#grid)" />
    <g stroke="rgba(130, 190, 175, 0.11)" strokeWidth="1.2" fill="none">
      <rect x="120" y="90" width="1360" height="720" rx="2" />
      <line x1="800" y1="90" x2="800" y2="810" />
      <circle cx="800" cy="450" r="110" />
      <circle cx="800" cy="450" r="3" fill="rgba(130,190,175,0.16)" stroke="none" />
      <rect x="120" y="260" width="190" height="380" />
      <rect x="1290" y="260" width="190" height="380" />
      <rect x="120" y="340" width="90" height="220" />
      <rect x="1390" y="340" width="90" height="220" />
      <path d="M310 390 A110 110 0 0 1 310 510" />
      <path d="M1290 390 A110 110 0 0 0 1290 510" />
      <path d="M120 120 A30 30 0 0 0 150 90" />
      <path d="M1450 90 A30 30 0 0 0 1480 120" />
      <path d="M120 780 A30 30 0 0 1 150 810" />
      <path d="M1450 810 A30 30 0 0 1 1480 780" />
    </g>
    <g stroke="rgba(217, 178, 72, 0.07)" strokeWidth="1" fill="none">
      <circle cx="800" cy="450" r="112" />
      <line x1="120" y1="450" x2="310" y2="450" strokeDasharray="6 10" />
      <line x1="1290" y1="450" x2="1480" y2="450" strokeDasharray="6 10" />
    </g>
  </svg>
);

const PricingScreen: React.FC<PricingScreenProps> = ({
  onCtaClick,
  ctaLabel = 'ASSINAR PLANO PREMIUM',
  ctaDisabled = false,
}) => {
  return (
    <main className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#05070c] px-4 py-3 text-white antialiased sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_45%,rgba(20,40,45,0.32)_0%,rgba(5,7,12,0)_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_50%_110%,rgba(12,90,70,0.12)_0%,transparent_70%)]"
      />
      <TacticalBackground />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-sm border border-white/[0.06] sm:inset-4"
      >
        <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-amber-400/35" />
        <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-amber-400/35" />
        <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-amber-400/35" />
        <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-amber-400/35" />
        <span className="absolute left-5 top-0 h-px w-16 bg-gradient-to-r from-amber-400/30 to-transparent" />
        <span className="absolute right-5 top-0 h-px w-16 bg-gradient-to-l from-amber-400/30 to-transparent" />
        <span className="absolute bottom-0 left-5 h-px w-16 bg-gradient-to-r from-amber-400/30 to-transparent" />
        <span className="absolute bottom-0 right-5 h-px w-16 bg-gradient-to-l from-amber-400/30 to-transparent" />
      </div>

      <div className="relative z-10 flex h-full w-full max-w-[980px] flex-col items-center justify-center">
        <header className="mb-[clamp(0.5rem,1.8vh,1.25rem)] flex flex-col items-center text-center">
          <FutcrmEmblem className="h-[clamp(64px,10vh,112px)] w-[clamp(64px,10vh,112px)] drop-shadow-[0_0_18px_rgba(70,220,190,0.18)]" />
          <p className="mt-2 text-[clamp(1.35rem,3.2vh,2.2rem)] font-black uppercase tracking-[0.28em] text-white [text-shadow:0_0_24px_rgba(100,230,200,0.12)]">
            <span className="text-white">FUT</span>
            <span className="bg-gradient-to-b from-[#A8F5E6] to-[#3CC9A8] bg-clip-text text-transparent">CRM</span>
          </p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.32em] text-slate-400/80 sm:text-[10px]">
            Gestão inteligente para seu racha
          </p>
        </header>

        <section
          aria-labelledby="plan-title"
          className="relative w-full max-w-[760px] rounded-[24px] border border-amber-500/35 bg-[linear-gradient(180deg,rgba(20,24,30,0.96)_0%,rgba(10,13,18,0.97)_100%)] px-[clamp(1rem,3vw,2.25rem)] pb-[clamp(0.9rem,2.2vh,1.6rem)] pt-[clamp(1rem,2.4vh,1.75rem)] shadow-[0_0_0_1px_rgba(245,158,11,0.08),0_0_36px_rgba(217,164,65,0.08),0_24px_60px_rgba(0,0,0,0.55)]"
        >
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className="inline-flex items-center whitespace-nowrap rounded-full border border-amber-400/45 bg-[#12161c] px-5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.12)]">
              Plano Único
            </span>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex h-[clamp(2.5rem,5vh,3.25rem)] w-[clamp(2.5rem,5vh,3.25rem)] shrink-0 items-center justify-center rounded-2xl border border-amber-500/25 bg-[radial-gradient(circle_at_30%_30%,#3a321f_0%,#181a1f_70%)] text-amber-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                <Crown className="h-[clamp(1.2rem,2.6vh,1.6rem)] w-[clamp(1.2rem,2.6vh,1.6rem)]" strokeWidth={2.1} />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400 sm:text-[11px]">
                  Plano Premium
                </p>
                <h1
                  id="plan-title"
                  className="mt-1 text-[clamp(1.45rem,3.8vw,2.35rem)] font-black uppercase leading-none tracking-tight text-white"
                >
                  Plano Premium
                </h1>
                <p className="mt-2 max-w-[34ch] text-[clamp(0.72rem,1.5vw,0.9rem)] leading-snug text-slate-400">
                  Tudo que seu racha precisa em um só lugar.
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center rounded-full border border-amber-500/30 bg-amber-500/[0.08] px-3 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-amber-400 sm:text-[10px]">
              Completo
            </span>
          </div>

          <div className="mt-[clamp(0.75rem,2vh,1.4rem)] flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-white/[0.06] pt-[clamp(0.75rem,1.8vh,1.2rem)]">
            <div>
              <div className="flex items-end gap-2">
                <span className="text-[clamp(2rem,4.8vw,3.25rem)] font-black leading-none tracking-tight text-white">
                  R$ 49,99
                </span>
                <span className="mb-1 text-[clamp(0.9rem,1.8vw,1.15rem)] font-medium text-slate-400">/ mês</span>
              </div>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300/90 sm:text-[11px]">
                Sem fidelidade
              </p>
            </div>

            <span className="inline-flex items-center gap-2 self-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.08)] sm:text-[12px]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              7 dias grátis para testar
            </span>
          </div>

          <div className="mt-[clamp(0.75rem,1.8vh,1.2rem)]">
            <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2 sm:gap-y-3">
              {BENEFITS.map((feature) => (
                <li key={feature} className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-amber-400/35 bg-amber-500/[0.08] text-[10px] font-bold leading-none text-amber-400">
                    ✓
                  </span>
                  <span className="text-[clamp(0.76rem,1.45vw,0.92rem)] leading-snug text-slate-200">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-[clamp(0.9rem,2.2vh,1.5rem)] border-t border-white/[0.06] pt-[clamp(0.8rem,1.8vh,1.2rem)]">
            <button
              type="button"
              onClick={onCtaClick}
              disabled={ctaDisabled}
              className="mx-auto flex w-full max-w-[420px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#19c9a0] via-[#10bfa0] to-[#0ea88f] px-6 py-[clamp(0.8rem,1.8vh,1rem)] text-[clamp(0.78rem,1.4vw,0.95rem)] font-black uppercase tracking-[0.16em] text-[#052a22] shadow-[0_10px_28px_rgba(16,185,150,0.22),inset_0_1px_0_rgba(255,255,255,0.25)] transition-[filter,box-shadow] duration-200 hover:brightness-110 hover:shadow-[0_14px_34px_rgba(16,185,150,0.3),inset_0_1px_0_rgba(255,255,255,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0d12] active:brightness-95 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {ctaLabel}
            </button>
          </div>
        </section>

        <p className="pointer-events-none absolute bottom-1 left-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-slate-500/35 sm:bottom-2 sm:left-2">
          FUTCRM
        </p>
      </div>
    </main>
  );
};

export default PricingScreen;
