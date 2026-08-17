import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import { getPositionBadgeStyle } from '../components/players/PlayerCard';
import clsx from 'clsx';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

const Statistics: React.FC = () => {
  const { state, updateState } = useAppContext();
  const [teamCollapsedState, setTeamCollapsedState] = useState<Record<string, boolean>>({});

  const match = state.currentActiveMatchStats;

  if (!match || !match.teams || match.teams.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider">Estatísticas da Partida</h1>
          <p className="text-xs text-slate-400">Lance as ações dos jogadores durante o jogo.</p>
        </div>
        <div className="text-center py-12">
          <i className="fa-solid fa-clipboard-list text-5xl text-slate-700 mb-4"></i>
          <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">Nenhuma partida em andamento</p>
          <p className="text-slate-500 text-xs mt-2">Vá em "Partida" para sortear as equipes e iniciar o jogo.</p>
        </div>
      </div>
    );
  }

  const handlePlacementChange = (placeNum: number, teamId: string) => {
    updateState({
      currentActiveMatchStats: {
        ...match,
        placements: {
          ...match.placements,
          [teamId]: placeNum
        }
      }
    });
  };

  const toggleTeamAccordion = (teamId: string) => {
    setTeamCollapsedState(prev => ({
      ...prev,
      [teamId]: !prev[teamId]
    }));
  };

  const getPlacementPoints = (place: number) => {
    if (place === 1) return 3;
    if (place === 2) return 2;
    if (place === 3) return 1;
    return 0;
  };

  const calculatePlayerPoints = (pId: string, placementPts: number) => {
    const st = match.playerStats[pId] || { goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };
    const goalsPts = (st.goals || 0) * 1;
    const assistsPts = (st.assists || 0) * 1;
    const cardsDeduction = ((st.yellowCards || 0) + (st.blueCards || 0) + (st.redCards || 0)) * 1;
    return placementPts + goalsPts + assistsPts - cardsDeduction;
  };

  const handleStatChange = (pId: string, statName: keyof typeof match.playerStats[0], value: string) => {
    const numValue = Math.max(0, parseInt(value) || 0);
    const existingStats = match.playerStats[pId] || { playerId: pId, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };
    
    updateState({
      currentActiveMatchStats: {
        ...match,
        playerStats: {
          ...match.playerStats,
          [pId]: {
            ...existingStats,
            [statName]: numValue
          }
        }
      }
    });
  };

  const finishMatch = () => {
    if (confirm('Deseja finalizar esta partida? As estatísticas serão somadas ao ranking e a partida irá para o histórico.')) {
      // Add stats to global players
      const updatedPlayers = state.players.map(p => {
        if (state.selectedPlayerIds.includes(p.id)) {
          const st = match.playerStats[p.id] || { goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };
          return {
            ...p,
            matches: p.matches + 1,
            goals: p.goals + (st.goals || 0),
            assists: p.assists + (st.assists || 0),
            yellowCards: p.yellowCards + (st.yellowCards || 0),
            blueCards: p.blueCards + (st.blueCards || 0),
            redCards: p.redCards + (st.redCards || 0),
          };
        }
        return p;
      });

      // Add match to history
      const history = [match, ...state.history];

      updateState({
        players: updatedPlayers,
        history,
        currentActiveMatchStats: null,
        formedTeams: [],
        selectedPlayerIds: []
      });

      alert("Partida finalizada com sucesso!");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Estatísticas da Partida</h1>
        <p className="text-xs text-slate-400">Lance as ações dos jogadores durante o jogo.</p>
      </div>

      <div className="neon-card p-4 rounded-2xl space-y-4">
        <h2 className="text-sm font-black text-white uppercase tracking-wider border-b border-white/10 pb-2">Classificação Final</h2>
        <div className="space-y-2">
          {Array.from({ length: match.teams.length }, (_, k) => k + 1).map(placeNum => {
            const medal = placeNum === 1 ? '🥇' : placeNum === 2 ? '🥈' : placeNum === 3 ? '🥉' : '';
            // Find which team has this placement
            let selectedTeamId = match.teams[placeNum - 1]?.id; // Default mapping
            Object.entries(match.placements).forEach(([tId, pNum]) => {
              if (pNum === placeNum) selectedTeamId = tId;
            });

            return (
              <div key={placeNum} className="bg-dark-950 p-3 rounded-xl border border-white/5 flex justify-between items-center gap-2">
                <span className="font-black text-white text-xs">{medal} {placeNum}º LUGAR</span>
                <select 
                  value={selectedTeamId}
                  onChange={(e) => handlePlacementChange(placeNum, e.target.value)}
                  className="bg-dark-900 text-neon-cyan font-bold border border-white/10 p-2 rounded-lg text-xs"
                >
                  {match.teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        {match.teams.map((t) => {
          const isExpanded = teamCollapsedState[t.id];
          const placementNum = match.placements[t.id] || (match.teams.findIndex(x => x.id === t.id) + 1);
          const placementPts = getPlacementPoints(placementNum);

          return (
            <div key={t.id} className="neon-card rounded-2xl overflow-hidden border border-neon-cyan/30 shadow-2xl">
              <div onClick={() => toggleTeamAccordion(t.id)} className="bg-dark-900/90 p-3.5 flex justify-between items-center cursor-pointer border-b border-white/10 hover:bg-white/5 transition">
                <div className="flex items-center gap-2.5">
                  <div className="w-3.5 h-3.5 rounded-full shadow-[0_0_10px_#ff0055]" style={{ backgroundColor: t.color }}></div>
                  <span className="font-black text-white text-xs md:text-sm uppercase tracking-wider">{t.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button type="button" className="bg-dark-950 border border-white/10 text-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer">
                    <span>{t.players.length} jogadores</span>
                    <i className={clsx("fa-solid text-neon-cyan text-[10px]", isExpanded ? "fa-chevron-up" : "fa-chevron-down")}></i>
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="p-3 space-y-3 bg-[#070710]">
                  {/* CABEÇALHOS DESKTOP */}
                  <div className="hidden md:grid grid-cols-[1.5fr_repeat(5,1fr)_80px] gap-3 px-3 text-[10px] font-black text-slate-500 uppercase tracking-wider text-center border-b border-white/5 pb-2">
                    <div className="text-left">Atleta</div>
                    <div>Gols ⚽</div>
                    <div>Assist. 🎯</div>
                    <div>A. Amar 🟨</div>
                    <div>A. Azul 🟦</div>
                    <div>A. Verm 🟥</div>
                    <div>Pts 🏆</div>
                  </div>

                  {t.players.map(p => {
                    const st = match.playerStats[p.id] || { goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };
                    const isMensalista = p.category === 'mensalista';
                    const totalPts = calculatePlayerPoints(p.id, placementPts);

                    return (
                      <div key={p.id} className="bg-[#0b0b14] p-3 rounded-2xl border border-white/5 grid grid-cols-1 md:grid-cols-[1.5fr_repeat(5,1fr)_80px] gap-3 items-center text-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-full border-2 border-neon-red overflow-hidden flex-shrink-0 bg-dark-800 shadow-md">
                            <img src={p.photo || DEFAULT_PLAYER_PHOTO} alt="Foto" className="w-full h-full object-cover" />
                          </div>
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-white text-sm">{p.name.split(' ')[0]}</span>
                              <span className={clsx("text-[10px] font-bold uppercase", isMensalista ? "text-neon-green" : "text-neon-orange")}>
                                • {isMensalista ? 'Mensalista' : 'Diarista'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={clsx("text-[9px] px-2 py-0.5 rounded-full font-black uppercase", getPositionBadgeStyle(p.position))}>
                                {p.position}
                              </span>
                            </div>
                            {!isMensalista && <span className="text-[10px] font-bold text-neon-green block">R$ {p.value.toFixed(2).replace('.', ',')}</span>}
                          </div>
                        </div>

                        <div className="grid grid-cols-5 md:contents gap-1.5 text-center">
                          <div className="bg-dark-950 p-2 rounded-xl border border-white/10 flex flex-col items-center justify-center min-h-[48px]">
                            <span className="text-[9px] text-slate-500 md:hidden block font-bold mb-1">⚽</span>
                            <input type="number" inputMode="numeric" min="0" value={st.goals} onChange={(e) => handleStatChange(p.id, 'goals', e.target.value)} className="w-full bg-transparent text-center font-bold text-neon-cyan text-sm focus:outline-none" />
                          </div>
                          <div className="bg-dark-950 p-2 rounded-xl border border-white/10 flex flex-col items-center justify-center min-h-[48px]">
                            <span className="text-[9px] text-slate-500 md:hidden block font-bold mb-1">🎯</span>
                            <input type="number" inputMode="numeric" min="0" value={st.assists} onChange={(e) => handleStatChange(p.id, 'assists', e.target.value)} className="w-full bg-transparent text-center font-bold text-white text-sm focus:outline-none" />
                          </div>
                          <div className="bg-dark-950 p-2 rounded-xl border border-white/10 flex flex-col items-center justify-center min-h-[48px]">
                            <span className="text-[9px] text-slate-500 md:hidden block font-bold mb-1">🟨</span>
                            <input type="number" inputMode="numeric" min="0" value={st.yellowCards} onChange={(e) => handleStatChange(p.id, 'yellowCards', e.target.value)} className="w-full bg-transparent text-center font-bold text-white text-sm focus:outline-none" />
                          </div>
                          <div className="bg-dark-950 p-2 rounded-xl border border-white/10 flex flex-col items-center justify-center min-h-[48px]">
                            <span className="text-[9px] text-slate-500 md:hidden block font-bold mb-1">🟦</span>
                            <input type="number" inputMode="numeric" min="0" value={st.blueCards} onChange={(e) => handleStatChange(p.id, 'blueCards', e.target.value)} className="w-full bg-transparent text-center font-bold text-white text-sm focus:outline-none" />
                          </div>
                          <div className="bg-dark-950 p-2 rounded-xl border border-white/10 flex flex-col items-center justify-center min-h-[48px]">
                            <span className="text-[9px] text-slate-500 md:hidden block font-bold mb-1">🟥</span>
                            <input type="number" inputMode="numeric" min="0" value={st.redCards} onChange={(e) => handleStatChange(p.id, 'redCards', e.target.value)} className="w-full bg-transparent text-center font-bold text-white text-sm focus:outline-none" />
                          </div>
                        </div>

                        <div className="flex md:justify-end justify-center">
                          <div className={clsx("bg-dark-950 border px-3 py-2 rounded-xl text-center min-w-[60px]", totalPts >= 0 ? 'border-neon-cyan/40 text-neon-cyan' : 'border-neon-red/40 text-neon-red')}>
                            <span className="text-base font-black block leading-none">{totalPts}</span>
                            <span className="text-[8px] uppercase tracking-wider font-bold">PTS</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button onClick={finishMatch} className="w-full mt-6 bg-dark-800 border border-neon-cyan/40 py-4 rounded-2xl text-neon-cyan font-black uppercase tracking-wider cursor-pointer hover:bg-neon-cyan/10 transition">
        Finalizar Partida e Enviar para Ranking
      </button>

    </div>
  );
};

export default Statistics;
