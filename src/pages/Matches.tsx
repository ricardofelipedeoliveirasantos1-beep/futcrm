import React, { useState, useMemo } from 'react';
import { useAppContext } from '../store/AppContext';
import type { MatchFormat, LegacyPlayer } from '../types';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

const Matches: React.FC = () => {
  const { state, updateState } = useAppContext();
  const navigate = useNavigate();

  const [activePositionFilter, setActivePositionFilter] = useState('goleiro');

  const handleFormatSelect = (fmt: MatchFormat) => {
    updateState({ currentFormat: fmt });
    if (fmt === 'Fut11') {
      updateState({ currentTeamCount: 2 });
    }
  };

  const getActivePositions = (fmt: MatchFormat) => {
    if (fmt === 'Fut5') return ['goleiro', 'zagueiro', 'atacante'];
    if (fmt === 'Fut7') return ['goleiro', 'zagueiro', 'meia', 'atacante'];
    return ['goleiro', 'zagueiro', 'lateral', 'volante', 'meia', 'atacante'];
  };

  const activePositions = getActivePositions(state.currentFormat);

  // If the currently selected filter isn't active in the new format, reset to first active position
  React.useEffect(() => {
    if (!activePositions.includes(activePositionFilter)) {
      setActivePositionFilter(activePositions[0]);
    }
  }, [state.currentFormat, activePositionFilter, activePositions]);

  const posNames: Record<string, string> = { goleiro: 'GOLEIROS', zagueiro: 'ZAGUEIROS', lateral: 'LATERAIS', volante: 'VOLANTES', meia: 'MEIAS', atacante: 'ATACANTES' };
  const posColors: Record<string, string> = { goleiro: 'text-amber-400', zagueiro: 'text-red-400', lateral: 'text-orange-400', volante: 'text-emerald-500', meia: 'text-emerald-400', atacante: 'text-blue-400' };

  const filteredPlayersByPosition = useMemo(() => {
    return state.players
      .filter(p => p.position.toLowerCase() === activePositionFilter)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  }, [state.players, activePositionFilter]);

  const togglePlayerSelection = (id: string) => {
    const isSelected = state.selectedPlayerIds.includes(id);
    if (isSelected) {
      updateState({ selectedPlayerIds: state.selectedPlayerIds.filter(pId => pId !== id) });
    } else {
      updateState({ selectedPlayerIds: [...state.selectedPlayerIds, id] });
    }
  };

  const handleRandomDraw = () => {
    const activePlayers = state.players.filter(p => state.selectedPlayerIds.includes(p.id));
    if (activePlayers.length === 0) return alert('Selecione pelo menos alguns jogadores.');

    const newTeams = Array.from({ length: state.currentTeamCount }, (_, idx) => ({
      id: `team-${Date.now()}-${idx}`,
      name: state.customTeamNames[idx] || `Time ${idx + 1}`,
      color: state.teamColors[idx] || '#ff0055',
      players: [] as LegacyPlayer[]
    }));

    activePositions.forEach(pos => {
      const posPlayers = activePlayers.filter(p => p.position.toLowerCase() === pos);
      // Shuffle array
      const shuffled = [...posPlayers].sort(() => Math.random() - 0.5);
      shuffled.forEach((p, i) => {
        newTeams[i % state.currentTeamCount].players.push(p);
      });
    });

    const placements: Record<string, number> = {};
    newTeams.forEach((team, idx) => {
      placements[team.id] = idx + 1;
    });

    updateState({
      formedTeams: newTeams,
      currentActiveMatchStats: {
        id: `match-${Date.now()}`,
        date: new Date().toISOString(),
        format: state.currentFormat,
        teams: newTeams,
        playerStats: {},
        placements
      }
    });

    navigate('/statistics');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Montar Partida</h1>
        <p className="text-xs text-slate-400">Selecione o formato e monte as equipes.</p>
      </div>

      {/* MATCH FORMAT OPTIONS */}
      <div className="neon-card rounded-2xl p-4 space-y-4">
        <h2 className="text-sm font-black text-white uppercase tracking-wider">Formato do Jogo</h2>
        <div className="grid grid-cols-3 gap-3">
          {(['Fut5', 'Fut7', 'Fut11'] as MatchFormat[]).map(fmt => (
            <button
              key={fmt}
              onClick={() => handleFormatSelect(fmt)}
              className={clsx(
                "p-2.5 rounded-xl border font-bold text-xs cursor-pointer transition",
                state.currentFormat === fmt ? "border-neon-cyan bg-neon-cyan/10 text-neon-cyan" : "border-white/10 bg-dark-950 text-slate-400 hover:border-white/30"
              )}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {/* TEAM COUNT OPTIONS */}
      <div className="neon-card rounded-2xl p-4 space-y-4">
        <h2 className="text-sm font-black text-white uppercase tracking-wider">Quantidade de Times</h2>
        <div className="flex gap-3">
          {(state.currentFormat === 'Fut11' ? [2] : [2, 3, 4]).map(count => (
            <button
              key={count}
              onClick={() => updateState({ currentTeamCount: count })}
              className={clsx(
                "p-2.5 flex-1 rounded-xl border font-bold text-xs cursor-pointer transition",
                state.currentTeamCount === count ? "border-neon-green bg-neon-green/10 text-neon-green" : "border-white/10 bg-dark-950 text-slate-400 hover:border-white/30"
              )}
            >
              {count} Times
            </button>
          ))}
        </div>
      </div>

      {/* PLAYERS BY POSITION */}
      <div className="neon-card rounded-2xl p-4 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-black text-white uppercase tracking-wider">Selecionar Jogadores</h2>
          <span className="text-xs text-neon-cyan font-bold">{state.selectedPlayerIds.length} selecionados</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
          {activePositions.map(pos => {
            const count = state.players.filter(p => p.position.toLowerCase() === pos).length;
            const isSelected = activePositionFilter === pos;
            return (
              <button
                key={pos}
                onClick={() => setActivePositionFilter(pos)}
                className={clsx(
                  "p-2.5 rounded-xl border font-bold text-xs flex justify-between items-center cursor-pointer transition",
                  isSelected ? `border-white/40 bg-white/5 ${posColors[pos]}` : `border-white/10 bg-dark-950 ${posColors[pos]} opacity-60 hover:opacity-100`
                )}
              >
                <span>{posNames[pos]}</span>
                <span className="text-[10px] bg-dark-900 px-2 py-0.5 rounded-full text-white">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2 mt-4 max-h-60 overflow-y-auto custom-scrollbar border-t border-white/10 pt-4">
          {filteredPlayersByPosition.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-4">Nenhum jogador nesta posição.</p>
          ) : (
            filteredPlayersByPosition.map(p => {
              const isSelected = state.selectedPlayerIds.includes(p.id);
              const isDiarista = p.category === 'diarista';
              
              return (
                <div 
                  key={p.id}
                  onClick={() => togglePlayerSelection(p.id)}
                  className={clsx(
                    "p-2.5 rounded-xl border flex justify-between items-center cursor-pointer text-xs transition",
                    isSelected ? "border-neon-cyan bg-neon-cyan/10 text-white" : "border-white/5 bg-dark-950 text-slate-400 hover:border-white/20"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <img src={p.photo || DEFAULT_PLAYER_PHOTO} alt="Foto" className="w-8 h-8 rounded-full object-cover border border-white/10" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white">{p.name.split(' ')[0]}</span>
                        {isDiarista && <span className="text-[10px] font-bold text-neon-orange">• Diarista</span>}
                      </div>
                      {isDiarista && <span className="text-[10px] text-neon-green font-bold block">R$ {p.value.toFixed(2).replace('.', ',')}</span>}
                    </div>
                  </div>
                  <i className={clsx("fa-solid fa-check-circle text-sm", isSelected ? "text-neon-cyan" : "text-slate-700")}></i>
                </div>
              );
            })
          )}
        </div>
      </div>

      <button 
        onClick={handleRandomDraw}
        className="w-full bg-neon-cyan py-3.5 rounded-xl text-slate-950 font-black uppercase tracking-wider neon-btn-cyan cursor-pointer transition hover:bg-cyan-400"
      >
        <i className="fa-solid fa-shuffle mr-2"></i> Sortear Aleatório
      </button>

    </div>
  );
};

export default Matches;
