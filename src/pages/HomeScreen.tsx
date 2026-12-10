import React from 'react';
import { Crown } from 'lucide-react';

const SoccerBall: React.FC<{ size: number; color: string }> = ({ size = 20, color = '#00F5A0' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    className="translate-x-[1px]"
  >
    {/* Contorno da bola */}
    <circle cx="12" cy="12" r="8" stroke={color} strokeWidth={2} />
    {/* Linças da bola de futebol (três linhas curvas) */}
    <path d="M8.5 10.5c-1.5 2 0 3.5 2 4.5s3.5 1.5 4.5 0s1.5-3.5 0-4.5c-2-1.5-3.5-1.5-4.5 0" stroke={color} strokeWidth={1.8} fill="none" />
    <path d="M15.5 14c-1.5 2 0 3.5 2 4.5s3.5 1.5 4.5 0s1.5-3.5 0-4.5c-2-1.5-3.5-1.5-4.5 0" stroke={color} strokeWidth={1.8} fill="none" transform="rotate(60 12 12)" />
    <path d="M15.5 9.5c-1.5 2 0 3.5 2 4.5s3.5 1.5 4.5 0s1.5-3.5 0-4.5c-2-1.5-3.5-1.5-4.5 0" stroke={color} strokeWidth={1.8} fill="none" transform="rotate(-60 12 12)" />
  </svg>
);

const HomeScreen: React.FC = () => {
  return (
    <main className="relative min-h-screen bg-[#020609] overflow-x-hidden">
      {/* Fundo com gradiente sutil */}
      <div className="pointer-events-none absolute inset-0">
        <div className="bg-[radial-gradient(ellipse_30%_20%_at_50%_20%,rgba(0,245,160,0.12),transparent_50%)]" />
        <div className="bg-[radial-gradient(ellipse_80%_60%_at_20%_80%,rgba(0,245,160,0.08),transparent_40%)]" />
      </div>

      {/* Linhas decorativas sutilmente visíveis */}
      <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-20">
        <defs>
          <pattern width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M120 0H0V120" fill="none" stroke="rgba(0,150,0,0.03)" strokeWidth="1" />
          </pattern>
        </defs>
      </svg>

      <div className="relative h-full max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">

        {/* Logo FUTCRM com bola de futebol */}
        <div className="flex flex-col items-center gap-4 mb-12">
          <div className="relative">
            {/* Ícone de bola de futebol personalizado */}
            <SoccerBall size={24} color="#00F5A0" />
            {/* Texto FUTCRM */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <p className="text-[clamp(1.5rem,8vw,4rem)] font-black uppercase tracking-[0.3em] text-[#00F5A0] drop-shadow-[0_0_24px_rgba(0,245,160,0.4)]">
                FUT<br />
                <span className="text-[clamp(0.8rem,5vw,1.5rem)] text-amber-400/90">CRM</span>
              </p>
            </div>
          </div>
          {/* Coroa dourada para Plano Premium */}
          <Crown
            className="h-8 w-8 text-[10px] text-[#FFC400] drop-shadow-[0_0_12px_rgba(255,196,0,0.3)]"
            strokeWidth={1.8}
          />
        </div>

        {/* Área de apresentação */}
        <div className="max-w-3xl text-center">
          <p className="text-[clamp(0.875rem,3vw,1.25rem)] text-slate-400 sm:text-base leading-relaxed mb-8">
            Gestão completa para seu racha, time ou pelada. Organize jogadores, partidas, estatísticas e muito mais em um só lugar.
          </p>

          {/* Benefícios em 2x2 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
            {/* Benefício 1 */}
            <div className="rounded-2xl bg-[rgba(0,245,160,0.08)] border border-cyan-500/20 p-5 sm:p-6 backdrop-blur-md hover:border-cyan-500/35 transition-all duration-300">
              <div className="h-10 w-10 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                <svg
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#00F5A0"
                  strokeWidth={2}
                >
                  <circle cx="6" cy="6" r="5" />
                  <line x1="3" y1="3" x2="21" y2="21" />
                  <line x1="21" y1="3" x2="3" y2="21" />
                </svg>
              </div>
              <h3 className="font-bold text-white text-[clamp(1rem,3vw,1.5rem)] mb-2">Gerencie seu time</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Controle escalas, posições e histórico de forma intuitiva.
              </p>
            </div>

            {/* Benefício 2 */}
            <div className="rounded-2xl bg-[rgba(0,245,160,0.08)] border border-cyan-500/20 p-5 sm:p-6 backdrop-blur-md hover:border-cyan-500/35 transition-all duration-300">
              <div className="h-10 w-10 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                <svg
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#00F5A0"
                  strokeWidth={2}
                >
                  <circle cx="6" cy="6" r="5" />
                  <line x1="3" y1="3" x2="21" y2="21" />
                  <line x1="21" y1="3" x2="3" y2="21" />
                </svg>
              </div>
              <h3 className="font-bold text-white text-[clamp(1rem,3vw,1.5rem)] mb-2">Organize partidas</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Crie e gerencie campeonatos, horários e convites em minutos.
              </p>
            </div>

            {/* Benefício 3 */}
            <div className="rounded-2xl bg-[rgba(0,245,160,0.08)] border border-cyan-500/20 p-5 sm:p-6 backdrop-blur-md hover:border-cyan-500/35 transition-all duration-300">
              <div className="h-10 w-10 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                <svg
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#00F5A0"
                  strokeWidth={2}
                >
                  <circle cx="6" cy="6" r="5" />
                  <line x1="3" y1="3" x2="21" y2="21" />
                  <line x1="21" y1="3" x2="3" y2="21" />
                </svg>
              </div>
              <h3 className="font-bold text-white text-[clamp(1rem,3vw,1.5rem)] mb-2">Acompanhe estatísticas</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Média de gols, aproveitamento, cartões e desempenho individual.
              </p>
            </div>

            {/* Benefício 4 */}
            <div className="rounded-2xl bg-[rgba(0,245,160,0.08)] border border-cyan-500/20 p-5 sm:p-6 backdrop-blur-md hover:border-cyan-500/35 transition-all duration-300">
              <div className="h-10 w-10 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                <svg
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#00F5A0"
                  strokeWidth={2}
                >
                  <circle cx="6" cy="6" r="5" />
                  <line x1="3" y1="3" x2="21" y2="21" />
                  <line x1="21" y1="3" x2="3" y2="21" />
                </svg>
              </div>
              <h3 className="font-bold text-white text-[clamp(1rem,3vw,1.5rem)] mb-2">Recursos avançados</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Transmissão ao vivo, arbitragem virtual e integração com plataformas externas.
              </p>
            </div>
          </div>

          {/* ÁCTIOES */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            {/* Botão Entrar */}
            <button
              type="button"
              className="flex items-center justify-center gap-2 rounded-full bg-[var(--neon-green,#00F5A0)] px-6 py-3 text-[11px] font-black uppercase tracking-wider text-[#020609] shadow-[0_0_24px_rgba(0,245,160,0.3)] hover:shadow-[0_0_36px_rgba(0,245,160,0.4)] transition-all duration-200 active:scale-[0.98]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.37A4 4 0 0 0 12.83 3h.35" />
                <line x1="19" y1="6" x2="23" y2="6" />
                <line x1="18" y1="3" x2="22" y2="3" />
              </svg>
              Entrar
            </button>

            {/* Card Plano Premium */}
            <div className="relative flex flex-col items-center justify-center gap-2 px-4 py-4 sm:px-6 sm:py-6 rounded-3xl bg-[linear-gradient(180deg,rgba(255,196,0,0.12)_0%,rgba(255,196,0,0.06)_100%)] border border-amber-500/30 shadow-[0_0_32px_rgba(255,196,0,0.1)] sm:pt-6 sm:pb-6">
              <div className="flex items-center gap-2">
                <Crown
                  className="h-5 w-5 text-[10px] text-[#FFC400] drop-shadow-[0_0_8px_rgba(255,196,0,0.3)]"
                  strokeWidth={2}
                />
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#FFC400]">Plano Premium</span>
              </div>
              <p className="mt-1 text-[clamp(0.75rem,3vw,1rem)] text-slate-400">
                R$ 49,99 / mês
              </p>
              <p className="mt-0.5 text-xs text-amber-300/80">
                7 dias grátis para testar
              </p>
              <span className="absolute top-3 right-3 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-amber-300">
                MAIS POPULAR
              </span>
            </div>
          </div>
        </div>

        {/* Selo/rótulo superior */}
        <p className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300/80">
          FUTCRM SaaS
        </p>
      </div>
    </main>
  );
};

export default HomeScreen;
