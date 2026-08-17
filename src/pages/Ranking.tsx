import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import clsx from 'clsx';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

const Ranking: React.FC = () => {
  const { state } = useAppContext();
  const [isExpanded, setIsExpanded] = useState(false);

  // Only mensalistas in ranking
  const mensalistas = state.players.filter(p => p.category === 'mensalista');
  
  // Sort by total points. For simplicity in the prototype it sorted by goals, 
  // but let's calculate total points based on the same logic used in stats.
  const calculateTotalPoints = (p: typeof mensalistas[0]) => {
    // Logic from original code: goals * 1 + assists * 1 - cards * 1 + placement points
    // Since the prototype saved goals/assists directly to player but we need real points...
    // The prototype actually just used `p.goals` for points in the renderRankings!
    // "sorted = [...mensalistas].sort((a,b) => b.goals - a.goals)"
    // Let's stick to the prototype's exact behavior to not break expectations.
    return p.goals; 
  };

  const sortedPlayers = [...mensalistas].sort((a, b) => calculateTotalPoints(b) - calculateTotalPoints(a));

  const top1 = sortedPlayers[0] || { name: '--', goals: 0, photo: '' };
  const top2 = sortedPlayers[1] || { name: '--', goals: 0, photo: '' };
  const top3 = sortedPlayers[2] || { name: '--', goals: 0, photo: '' };

  const restList = sortedPlayers.slice(3);

  const formatName = (name: string) => name.split(' ')[0] || '--';

  return (
    <div className="space-y-5 pb-20">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Ranking Geral dos Atletas</h1>
        <p className="text-xs text-slate-400">Exclusivo de partidas finalizadas (Mensalistas).</p>
      </div>

      <div className="neon-card p-4 rounded-2xl space-y-4 border border-neon-cyan/40">
        <div className="flex justify-between items-center border-b border-white/10 pb-2">
          <span className="font-bold text-xs text-neon-cyan uppercase">🏆 Pódio Geral</span>
          <button 
            type="button" 
            onClick={() => setIsExpanded(!isExpanded)} 
            className="text-[10px] bg-dark-950 text-neon-cyan px-2.5 py-1 rounded-lg border border-white/10 font-bold hover:bg-neon-cyan/20 cursor-pointer transition"
          >
            {isExpanded ? 'Encolher ▴' : 'Expandir ▾'}
          </button>
        </div>

        {/* PÓDIO (3º ESQUERDA, 1º CENTRO MAIOR, 2º DIREITA) */}
        <div className="grid grid-cols-3 gap-2 items-end pt-2 pb-1 text-center">
          {/* 3º LUGAR */}
          <div className="flex flex-col items-center gap-1">
            <div className="w-14 h-14 rounded-full border-2 border-amber-600 shadow-[0_0_10px_#d97706] overflow-hidden bg-dark-950">
              <img src={top3.photo || DEFAULT_PLAYER_PHOTO} alt="3rd" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] font-bold text-amber-500 uppercase block">3º Lugar</span>
            <span className="text-xs font-bold text-white truncate w-full">{formatName(top3.name)}</span>
            <span className="text-[10px] font-black text-neon-cyan">{calculateTotalPoints(top3)} pts</span>
          </div>

          {/* 1º LUGAR (CENTRAL DESTAQUE) */}
          <div className="flex flex-col items-center gap-1 -mt-4 relative z-10">
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 border-yellow-400 shadow-[0_0_15px_#ffd700] overflow-hidden bg-dark-950 relative">
              <img src={top1.photo || DEFAULT_PLAYER_PHOTO} alt="1st" className="w-full h-full object-cover" />
            </div>
            <span className="text-xs font-black text-yellow-400 uppercase block mt-1">1º Lugar 👑</span>
            <span className="text-sm font-black text-white truncate w-full">{formatName(top1.name)}</span>
            <span className="text-xs font-black text-neon-cyan">{calculateTotalPoints(top1)} pts</span>
          </div>

          {/* 2º LUGAR */}
          <div className="flex flex-col items-center gap-1">
            <div className="w-14 h-14 rounded-full border-2 border-slate-300 shadow-[0_0_10px_#cbd5e1] overflow-hidden bg-dark-950">
              <img src={top2.photo || DEFAULT_PLAYER_PHOTO} alt="2nd" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] font-bold text-slate-300 uppercase block">2º Lugar</span>
            <span className="text-xs font-bold text-white truncate w-full">{formatName(top2.name)}</span>
            <span className="text-[10px] font-black text-neon-cyan">{calculateTotalPoints(top2)} pts</span>
          </div>
        </div>

        {/* LISTA COMPLETA */}
        <div className={clsx("border-t border-white/10 pt-2 transition-all", isExpanded ? "block" : "hidden")}>
          {restList.length === 0 ? (
            <div className="text-center text-xs text-slate-500 py-4">Não há mais jogadores no ranking.</div>
          ) : (
            <div className="space-y-1">
              {restList.map((p, idx) => (
                <div key={p.id} className="p-2.5 flex justify-between items-center text-xs bg-dark-900 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 font-bold w-4 text-right">{idx + 4}º</span>
                    <img src={p.photo || DEFAULT_PLAYER_PHOTO} alt="Foto" className="w-6 h-6 rounded-full object-cover border border-white/10" />
                    <span className="text-white font-bold">{p.name}</span>
                  </div>
                  <span className="text-neon-cyan font-black">{calculateTotalPoints(p)} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Ranking;
