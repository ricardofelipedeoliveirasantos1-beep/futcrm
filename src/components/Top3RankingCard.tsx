import React from 'react';
import { Crown } from 'lucide-react';
import clsx from 'clsx';

interface Top3RankingCardProps {
  title: string;
  icon: React.ReactNode;
  theme: 'yellow' | 'orange' | 'purple';
  players: any[]; // Array com os 3 primeiros colocados
  unit: string;
  valueKey: string;
}

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

export const Top3RankingCard: React.FC<Top3RankingCardProps> = ({ title, icon, theme, players, unit, valueKey }) => {
  const top1 = players[0] || null;
  const top2 = players[1] || null;
  const top3 = players[2] || null;

  const formatName = (name?: string) => name ? name.split(' ')[0] : '--';
  const getValue = (p: any) => p ? p[valueKey] : 0;

  const themeConfig = {
    yellow: {
      border: 'border-yellow-500/30',
      text: 'text-yellow-400',
      bg1: 'bg-gradient-to-t from-yellow-900/40 to-yellow-600/10',
      bg2: 'bg-gradient-to-t from-yellow-900/20 to-yellow-800/10',
      bg3: 'bg-gradient-to-t from-yellow-900/20 to-yellow-800/10',
      baseBorder: 'border-yellow-600/30'
    },
    orange: {
      border: 'border-orange-500/30',
      text: 'text-orange-400',
      bg1: 'bg-gradient-to-t from-orange-900/40 to-orange-600/10',
      bg2: 'bg-gradient-to-t from-orange-900/20 to-orange-800/10',
      bg3: 'bg-gradient-to-t from-orange-900/20 to-orange-800/10',
      baseBorder: 'border-orange-600/30'
    },
    purple: {
      border: 'border-purple-500/30',
      text: 'text-purple-400',
      bg1: 'bg-gradient-to-t from-purple-900/40 to-purple-600/10',
      bg2: 'bg-gradient-to-t from-purple-900/20 to-purple-800/10',
      bg3: 'bg-gradient-to-t from-purple-900/20 to-purple-800/10',
      baseBorder: 'border-purple-600/30'
    }
  };

  const tc = themeConfig[theme];

  return (
    <div className="neon-card rounded-3xl p-4 sm:p-5 border border-blue-500/30 bg-[#121214] shadow-[0_0_20px_rgba(59,130,246,0.05)] w-full relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <div className={tc.text}>{icon}</div>
        <h2 className={clsx("text-sm font-black uppercase tracking-widest", tc.text)}>{title}</h2>
      </div>

      {/* Podium Grid */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end h-36 sm:h-40">
        
        {/* 3rd Place */}
        <div className="flex flex-col items-center">
          <div className="flex flex-col items-center gap-0.5">
            <div className={clsx("w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 overflow-hidden bg-dark-900 shadow-lg", tc.border)}>
              <img src={top3?.photo || DEFAULT_PLAYER_PHOTO} alt="3rd" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] font-bold text-white truncate max-w-[70px]">{formatName(top3?.name)}</span>
            <span className={clsx("text-[9px] sm:text-[10px] font-black", tc.text)}>{getValue(top3)} {unit}</span>
          </div>
          {/* Base */}
          <div className={clsx("w-full mt-1.5 rounded-t-lg border-t border-l border-r flex items-center justify-center h-10 sm:h-12", tc.bg3, tc.baseBorder)}>
            <span className={clsx("text-sm sm:text-base font-black opacity-60", tc.text)}>3º</span>
          </div>
        </div>

        {/* 1st Place */}
        <div className="flex flex-col items-center -mt-6 relative z-10">
          <div className="flex flex-col items-center gap-0.5">
            <Crown className={clsx("w-5 h-5 sm:w-6 sm:h-6 animate-bounce -mb-1 filter drop-shadow-md", tc.text)} />
            <div className={clsx("w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 overflow-hidden bg-dark-900 shadow-xl", tc.border)}>
              <img src={top1?.photo || DEFAULT_PLAYER_PHOTO} alt="1st" className="w-full h-full object-cover" />
            </div>
            <span className="text-[11px] sm:text-xs font-extrabold text-white truncate max-w-[80px]">{formatName(top1?.name)}</span>
            <span className={clsx("text-[10px] sm:text-[11px] font-black", tc.text)}>{getValue(top1)} {unit}</span>
          </div>
          {/* Base */}
          <div className={clsx("w-full mt-1.5 rounded-t-lg border-t border-l border-r flex items-center justify-center h-20 sm:h-24 shadow-xl", tc.bg1, tc.baseBorder)}>
            <span className={clsx("text-lg sm:text-xl font-black drop-shadow-md", tc.text)}>1º</span>
          </div>
        </div>

        {/* 2nd Place */}
        <div className="flex flex-col items-center">
          <div className="flex flex-col items-center gap-0.5">
            <div className={clsx("w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 overflow-hidden bg-dark-900 shadow-lg", tc.border)}>
              <img src={top2?.photo || DEFAULT_PLAYER_PHOTO} alt="2nd" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] font-bold text-white truncate max-w-[70px]">{formatName(top2?.name)}</span>
            <span className={clsx("text-[9px] sm:text-[10px] font-black", tc.text)}>{getValue(top2)} {unit}</span>
          </div>
          {/* Base */}
          <div className={clsx("w-full mt-1.5 rounded-t-lg border-t border-l border-r flex items-center justify-center h-14 sm:h-16", tc.bg2, tc.baseBorder)}>
            <span className={clsx("text-sm sm:text-base font-black opacity-80", tc.text)}>2º</span>
          </div>
        </div>

      </div>
    </div>
  );
};
