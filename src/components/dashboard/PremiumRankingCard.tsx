import React, { useState, useMemo } from 'react';
import { Crown } from 'lucide-react';
import clsx from 'clsx';
import type { PlayerRankingStats } from '../../hooks/useRankings';

export interface PremiumRankingCardProps {
  title: React.ReactNode;
  subtitle?: string;
  icon: React.ReactNode;
  players: PlayerRankingStats[];
  unit: string;
  valueKey: 'points' | 'goals' | 'assists' | 'champion' | 'ralabosta';
  onClick: () => void;
}

const GoldenLaurelBranch: React.FC<{ flipped?: boolean }> = ({ flipped = false }) => (
  <svg
    viewBox="0 0 60 40"
    className={clsx(
      "w-7 h-5 sm:w-9 sm:h-6 text-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.7)] shrink-0",
      flipped && "scale-x-[-1]"
    )}
    fill="currentColor"
  >
    <path d="M5,35 C15,30 25,22 35,10 C32,15 26,18 20,20 C14,22 8,26 5,35 Z" opacity="0.9" />
    <path d="M12,28 C15,22 22,17 30,15 C26,18 20,22 17,26 Z" opacity="0.8" />
    <path d="M22,20 C26,14 34,10 42,8 C38,12 32,15 28,18 Z" opacity="0.9" />
    <path d="M32,13 C36,7 44,4 52,3 C48,7 42,10 38,12 Z" opacity="1" />
    <path d="M42,7 C47,3 54,1 58,0 C56,4 51,7 47,8 Z" opacity="1" />
  </svg>
);

const PlayerAvatar: React.FC<{
  photo?: string;
  name?: string;
  sizeClass: string;
  borderClass: string;
}> = ({ photo, name, sizeClass, borderClass }) => {
  const [hasError, setHasError] = useState(false);
  const initials = useMemo(() => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }, [name]);

  if (photo && !hasError) {
    return (
      <div className={clsx("rounded-full overflow-hidden bg-dark-900 shrink-0 select-none", sizeClass, borderClass)}>
        <img
          src={photo}
          alt={name || 'Jogador'}
          className="w-full h-full object-cover pointer-events-none"
          onError={() => setHasError(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={clsx(
        "rounded-full flex items-center justify-center font-black text-white select-none bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 shrink-0",
        sizeClass,
        borderClass
      )}
    >
      <span className="text-[10px] sm:text-xs tracking-wider text-slate-200">{initials}</span>
    </div>
  );
};

export const PremiumRankingCard: React.FC<PremiumRankingCardProps> = ({
  title,
  subtitle,
  icon,
  players,
  unit,
  valueKey,
  onClick
}) => {
  // Garantir exatamente 5 slots (1º ao 5º colocados)
  const top5 = useMemo(() => {
    const list: (PlayerRankingStats | null)[] = [];
    for (let i = 0; i < 5; i++) {
      list.push(players[i] || null);
    }
    return list;
  }, [players]);

  const p1 = top5[0]; // 1º lugar (Centro)
  const p2 = top5[1]; // 2º lugar (Esquerda do 1º)
  const p3 = top5[2]; // 3º lugar (Direita do 1º)
  const p4 = top5[3]; // 4º lugar (Extremidade Esquerda)
  const p5 = top5[4]; // 5º lugar (Extremidade Direita)

  const formatFirstName = (name?: string) => {
    if (!name) return '--';
    const parts = name.trim().split(' ');
    return parts[0];
  };

  const formatValue = (p: PlayerRankingStats | null) => {
    if (!p) return '0';
    const val = p[valueKey] ?? 0;
    // No card de assistências, se for menor que 10, formata com zero à esquerda conforme o design
    if (valueKey === 'assists' && val >= 0 && val < 10) {
      return `0${val}`;
    }
    return `${val}`;
  };

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="w-full rounded-2xl sm:rounded-3xl border border-[#00D9FF] bg-[#070D18] shadow-[0_0_20px_rgba(0,217,255,0.22)] relative overflow-hidden cursor-pointer transition-all duration-200 hover:scale-[1.01] hover:shadow-[0_0_26px_rgba(0,217,255,0.32)] active:scale-[0.99] select-none p-3.5 sm:p-4.5"
    >
      {/* 1. EFEITO DE REFLETORES DE ESTÁDIO (Top Lighting Floodlights) */}
      <div className="absolute top-0 left-0 w-1/2 h-36 bg-[radial-gradient(ellipse_at_top_left,rgba(0,217,255,0.25),transparent_70%)] pointer-events-none" />
      <div className="absolute top-0 right-0 w-1/2 h-36 bg-[radial-gradient(ellipse_at_top_right,rgba(0,217,255,0.25),transparent_70%)] pointer-events-none" />
      <div className="absolute top-0 left-1/4 right-1/4 h-28 bg-[radial-gradient(ellipse_at_top,rgba(0,217,255,0.14),transparent_75%)] pointer-events-none" />

      {/* Pontos de luz de refletores no topo */}
      <div className="absolute top-1 left-4 right-4 flex justify-between opacity-35 pointer-events-none">
        <div className="flex gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#00D9FF]" />
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#00D9FF]" />
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#00D9FF]" />
        </div>
        <div className="flex gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#00D9FF]" />
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#00D9FF]" />
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#00D9FF]" />
        </div>
      </div>

      {/* 2. EFEITO DE GRAMADO NA PARTE INFERIOR (Turf Bottom) */}
      <div className="absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-emerald-950/60 via-green-950/20 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent pointer-events-none" />

      {/* 3. CABEÇALHO DO CARD (Com ramos dourados de louros) */}
      <div className="flex items-center justify-between mb-3 relative z-10">
        {/* Ramo de Louro Dourado - Esquerda */}
        <GoldenLaurelBranch />

        {/* Título Centralizado com Ícone e Subtítulo */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 px-1 text-center min-w-0">
          <div className="shrink-0 flex items-center justify-center">
            {icon}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-1.5 leading-tight">
            <h3 className="text-white font-black text-xs sm:text-sm tracking-wide uppercase">
              {title}
            </h3>
            {subtitle && (
              <span className="text-[#94A3B8] font-medium text-[10px] sm:text-xs">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        {/* Ramo de Louro Dourado - Direita (Espelhado) */}
        <GoldenLaurelBranch flipped />
      </div>

      {/* 4. DISPOSIÇÃO DOS 5 JOGADORES NO PÓDIO: [4º] [2º] [1º] [3º] [5º] */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 items-end pt-1 relative z-10">
        
        {/* === COLUNA 1: 4º LUGAR (Extremidade Esquerda) === */}
        <div className="flex flex-col items-center min-w-0">
          {/* Badge 4º */}
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#0a1b2e] border border-cyan-400/80 text-white font-black text-[8px] sm:text-[9px] flex items-center justify-center shadow-[0_0_6px_rgba(0,217,255,0.4)] mb-1">
            4º
          </div>
          {/* Foto Circular */}
          <PlayerAvatar
            photo={p4?.photo}
            name={p4?.name}
            sizeClass="w-9 h-9 sm:w-10 sm:h-10"
            borderClass="border-2 border-cyan-400/70 shadow-[0_0_8px_rgba(0,217,255,0.35)]"
          />
          {/* Nome */}
          <span className="text-white font-bold text-[9px] sm:text-[10px] truncate w-full text-center mt-1 leading-tight">
            {formatFirstName(p4?.name)}
          </span>
          {/* Pedestal Box */}
          <div className="w-full mt-1 rounded-lg sm:rounded-xl border border-cyan-500/40 bg-gradient-to-b from-[#0e2238]/90 via-[#071322]/90 to-[#030912]/95 shadow-[0_0_10px_rgba(0,217,255,0.15)] flex flex-col items-center justify-center py-1 sm:py-1.5 px-0.5 min-h-[38px] sm:min-h-[44px]">
            <span className="text-[#00D9FF] font-black text-xs sm:text-sm leading-none">
              {formatValue(p4)}
            </span>
            <span className="text-[#00D9FF]/70 text-[8px] sm:text-[9px] font-bold uppercase tracking-tight mt-0.5">
              {unit}
            </span>
          </div>
        </div>

        {/* === COLUNA 2: 2º LUGAR (Prata - Esquerda do 1º) === */}
        <div className="flex flex-col items-center min-w-0">
          {/* Badge 2º (Prata) */}
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-700/80 border border-slate-300 text-white font-black text-[9px] sm:text-[10px] flex items-center justify-center shadow-[0_0_8px_rgba(203,213,225,0.5)] mb-1">
            2º
          </div>
          {/* Foto Circular */}
          <PlayerAvatar
            photo={p2?.photo}
            name={p2?.name}
            sizeClass="w-10 h-10 sm:w-11 sm:h-11"
            borderClass="border-2 border-slate-300 shadow-[0_0_12px_rgba(203,213,225,0.4)]"
          />
          {/* Nome */}
          <span className="text-white font-bold text-[9px] sm:text-[11px] truncate w-full text-center mt-1 leading-tight">
            {formatFirstName(p2?.name)}
          </span>
          {/* Pedestal Box */}
          <div className="w-full mt-1 rounded-lg sm:rounded-xl border border-slate-400/60 bg-gradient-to-b from-slate-600/40 via-slate-800/40 to-[#0e141f]/95 shadow-[0_0_12px_rgba(203,213,225,0.2)] flex flex-col items-center justify-center py-1.5 px-0.5 min-h-[44px] sm:min-h-[50px]">
            <span className="text-white font-black text-xs sm:text-sm leading-none">
              {formatValue(p2)}
            </span>
            <span className="text-slate-300/80 text-[8px] sm:text-[9px] font-bold uppercase tracking-tight mt-0.5">
              {unit}
            </span>
          </div>
        </div>

        {/* === COLUNA 3: 1º LUGAR (Ouro - Centralizado / Destaque) === */}
        <div className="flex flex-col items-center min-w-0 -mt-3.5 relative z-20">
          {/* Coroa Dourada */}
          <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)] -mb-1 animate-pulse" />
          {/* Foto Circular Maior */}
          <div className="relative">
            <PlayerAvatar
              photo={p1?.photo}
              name={p1?.name}
              sizeClass="w-12 h-12 sm:w-14 sm:h-14"
              borderClass="border-2 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.7)]"
            />
            {/* Badge 1º sobreposto na parte inferior da foto */}
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 sm:w-5.5 sm:h-5.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-black text-[9px] sm:text-[10px] flex items-center justify-center shadow-[0_0_8px_rgba(245,158,11,0.8)] border border-amber-200">
              1º
            </div>
          </div>
          {/* Nome */}
          <span className="text-white font-black text-[10px] sm:text-xs truncate w-full text-center mt-2.5 leading-tight">
            {formatFirstName(p1?.name)}
          </span>
          {/* Pedestal Box (Maior e com mais destaque) */}
          <div className="w-full mt-1 rounded-lg sm:rounded-xl border-2 border-amber-400 bg-gradient-to-b from-amber-500/35 via-amber-600/20 to-[#1c1205]/95 shadow-[0_0_18px_rgba(245,158,11,0.45)] flex flex-col items-center justify-center py-1.5 px-0.5 min-h-[50px] sm:min-h-[58px]">
            <span className="text-amber-300 font-black text-sm sm:text-base leading-none drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]">
              {formatValue(p1)}
            </span>
            <span className="text-amber-200/90 text-[8px] sm:text-[9px] font-bold uppercase tracking-tight mt-0.5">
              {unit}
            </span>
          </div>
        </div>

        {/* === COLUNA 4: 3º LUGAR (Bronze - Direita do 1º) === */}
        <div className="flex flex-col items-center min-w-0">
          {/* Badge 3º (Bronze) */}
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-950/80 border border-amber-600 text-amber-200 font-black text-[9px] sm:text-[10px] flex items-center justify-center shadow-[0_0_8px_rgba(180,83,9,0.5)] mb-1">
            3º
          </div>
          {/* Foto Circular */}
          <PlayerAvatar
            photo={p3?.photo}
            name={p3?.name}
            sizeClass="w-10 h-10 sm:w-11 sm:h-11"
            borderClass="border-2 border-amber-700/90 shadow-[0_0_12px_rgba(180,83,9,0.4)]"
          />
          {/* Nome */}
          <span className="text-white font-bold text-[9px] sm:text-[11px] truncate w-full text-center mt-1 leading-tight">
            {formatFirstName(p3?.name)}
          </span>
          {/* Pedestal Box */}
          <div className="w-full mt-1 rounded-lg sm:rounded-xl border border-amber-600/60 bg-gradient-to-b from-amber-900/35 via-[#241308]/40 to-[#120803]/95 shadow-[0_0_12px_rgba(180,83,9,0.2)] flex flex-col items-center justify-center py-1.5 px-0.5 min-h-[44px] sm:min-h-[50px]">
            <span className="text-amber-500 font-black text-xs sm:text-sm leading-none">
              {formatValue(p3)}
            </span>
            <span className="text-amber-500/80 text-[8px] sm:text-[9px] font-bold uppercase tracking-tight mt-0.5">
              {unit}
            </span>
          </div>
        </div>

        {/* === COLUNA 5: 5º LUGAR (Extremidade Direita) === */}
        <div className="flex flex-col items-center min-w-0">
          {/* Badge 5º */}
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#0a1b2e] border border-cyan-400/80 text-white font-black text-[8px] sm:text-[9px] flex items-center justify-center shadow-[0_0_6px_rgba(0,217,255,0.4)] mb-1">
            5º
          </div>
          {/* Foto Circular */}
          <PlayerAvatar
            photo={p5?.photo}
            name={p5?.name}
            sizeClass="w-9 h-9 sm:w-10 sm:h-10"
            borderClass="border-2 border-cyan-400/70 shadow-[0_0_8px_rgba(0,217,255,0.35)]"
          />
          {/* Nome */}
          <span className="text-white font-bold text-[9px] sm:text-[10px] truncate w-full text-center mt-1 leading-tight">
            {formatFirstName(p5?.name)}
          </span>
          {/* Pedestal Box */}
          <div className="w-full mt-1 rounded-lg sm:rounded-xl border border-cyan-500/40 bg-gradient-to-b from-[#0e2238]/90 via-[#071322]/90 to-[#030912]/95 shadow-[0_0_10px_rgba(0,217,255,0.15)] flex flex-col items-center justify-center py-1 sm:py-1.5 px-0.5 min-h-[38px] sm:min-h-[44px]">
            <span className="text-[#00D9FF] font-black text-xs sm:text-sm leading-none">
              {formatValue(p5)}
            </span>
            <span className="text-[#00D9FF]/70 text-[8px] sm:text-[9px] font-bold uppercase tracking-tight mt-0.5">
              {unit}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};

