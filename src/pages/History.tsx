import React, { useState, useMemo, useEffect } from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { matchService } from '../services/matchService';
import type { MatchStats, MatchFormat } from '../types';
import { getPositionStyle } from '../utils/positionColors';
import { 
  ChevronRight, 
  ChevronUp, 
  ChevronDown, 
  History as HistoryIcon, 
  Edit3, 
  AlertTriangle, 
  Check, 
  Trophy 
} from 'lucide-react';
import clsx from 'clsx';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

const History: React.FC = () => {
  const { state, updateState } = useAppContext();
  const { currentOrganization } = useOrganization();
  const organizationId = currentOrganization?.id;
  const activeFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';
  
  // Partida selecionada para exibir a tela "Histórico > Detalhes da Partida"
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [editedMatch, setEditedMatch] = useState<MatchStats | null>(null);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamCollapsedState, setTeamCollapsedState] = useState<Record<string, boolean>>({});
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Carregar dados atualizados do Supabase ao montar/mudar organização ou modalidade
  useEffect(() => {
    if (!organizationId) return;
    matchService.getMatchHistoryFromSupabase(organizationId, activeFormat).then(dbMatches => {
      if (dbMatches) {
        const mergedHistory = dbMatches;
        const recalculatedPlayers = matchService.recalculatePlayerTotalsFromHistory(state.players, mergedHistory);
        updateState({
          history: mergedHistory,
          players: recalculatedPlayers
        });
      }
    });
  }, [organizationId, activeFormat]);

  const selectedMatch = useMemo(() => {
    if (!selectedMatchId) return null;
    return (state.history || []).find(m => m.id === selectedMatchId) || null;
  }, [selectedMatchId, state.history]);

  // Abrir tela de detalhes
  const handleOpenDetails = (match: MatchStats) => {
    setSelectedMatchId(match.id);
    setEditedMatch(JSON.parse(JSON.stringify(match)));
    setEditingTeamId(null);
    setSaveSuccessMsg(null);
    
    // Primeiro time aberto por padrão, outros fechados
    const initialCollapsed: Record<string, boolean> = {};
    if (match.teams && match.teams.length > 0) {
      match.teams.forEach((t, idx) => {
        initialCollapsed[t.id] = idx !== 0;
      });
    }
    setTeamCollapsedState(initialCollapsed);
  };

  // Voltar para listagem do Histórico
  const handleBackToList = () => {
    if (editingTeamId) {
      if (!confirm("Deseja sair da visualização? As alterações não salvas no time em edição serão perdidas.")) {
        return;
      }
    }
    setSelectedMatchId(null);
    setEditedMatch(null);
    setEditingTeamId(null);
    setSaveSuccessMsg(null);
  };

  // Alternar acordeão do time (toque na barra)
  const toggleTeamAccordion = (teamId: string) => {
    setTeamCollapsedState(prev => ({
      ...prev,
      [teamId]: !prev[teamId]
    }));
  };

  // Alternar modo de edição para um time específico (chamado pelo botão na barra)
  const handleToggleEditTeam = (teamId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Evita expandir/encolher ao tocar no botão

    if (!currentMatch) return;

    // Se este time já está em edição, salva as alterações
    if (editingTeamId === teamId) {
      handleSaveTeamCorrections(teamId);
      return;
    }

    // Se outro time já estiver sendo editado, orienta finalizar o anterior
    if (editingTeamId && editingTeamId !== teamId) {
      const activeTeamName = currentMatch.teams.find(t => t.id === editingTeamId)?.name || 'o outro time';
      alert(`Finalize ou cancele a correção do time ${activeTeamName} antes de editar outro time.`);
      return;
    }

    // Ativa edição apenas para este time e garante que ele esteja expandido
    setEditingTeamId(teamId);
    setTeamCollapsedState(prev => ({
      ...prev,
      [teamId]: false
    }));
  };

  // Cancelar edição de um time
  const handleCancelEditTeam = (teamId: string) => {
    if (!selectedMatch || !editedMatch) return;

    // Restaura as estatísticas dos jogadores deste time a partir da partida selecionada original
    const team = selectedMatch.teams.find(t => t.id === teamId);
    if (team) {
      const restoredStats = { ...editedMatch.playerStats };
      team.players.forEach(p => {
        restoredStats[p.id] = selectedMatch.playerStats[p.id] 
          ? { ...selectedMatch.playerStats[p.id] } 
          : { playerId: p.id, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };
      });

      setEditedMatch({
        ...editedMatch,
        playerStats: restoredStats
      });
    }

    setEditingTeamId(null);
  };

  // Ajuste direto de valor numérico para jogador
  const handleEditStatChange = (playerId: string, field: 'goals' | 'assists' | 'yellowCards' | 'blueCards' | 'redCards', valStr: string) => {
    if (!editedMatch) return;
    const numValue = Math.max(0, parseInt(valStr) || 0);

    const currentStats = editedMatch.playerStats[playerId] || {
      playerId,
      goals: 0,
      assists: 0,
      yellowCards: 0,
      blueCards: 0,
      redCards: 0
    };

    setEditedMatch({
      ...editedMatch,
      playerStats: {
        ...editedMatch.playerStats,
        [playerId]: {
          ...currentStats,
          [field]: numValue
        }
      },
      updatedAt: new Date().toISOString()
    });
  };

  // Salvar Correções do Time Específico com Recálculo Seguro por Fonte Única
  const handleSaveTeamCorrections = async (teamId: string) => {
    if (!selectedMatch || !editedMatch) return;

    const team = editedMatch.teams.find(t => t.id === teamId);
    if (!team) return;

    // 1. Atualizar histórico com a partida corrigida
    const updatedHistory = (state.history || []).map(m => m.id === editedMatch.id ? editedMatch : m);

    // 2. Persistir no Supabase
    await matchService.saveMatchToSupabase(editedMatch, organizationId);

    // 3. Recalcular os totais dos jogadores diretamente a partir do histórico (fonte única)
    const updatedPlayers = matchService.recalculatePlayerTotalsFromHistory(state.players, updatedHistory);

    // 4. Se esta partida estiver ativa em Estatísticas, manter alinhada
    const updatedActiveMatch = state.currentActiveMatchStats?.id === editedMatch.id 
      ? editedMatch 
      : state.currentActiveMatchStats;

    updateState({
      players: updatedPlayers,
      history: updatedHistory,
      currentActiveMatchStats: updatedActiveMatch
    });

    setEditingTeamId(null);
    setSaveSuccessMsg(`Correções do ${team.name} salvas com sucesso no banco de dados!`);
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  // Helper para pluralização de gols: 0 gols, 1 gol, 2 gols
  const formatGoalsLabel = (count: number) => {
    return count === 1 ? '1 gol' : `${count} gols`;
  };

  // Objeto ativo de partida
  const currentMatch = editedMatch || selectedMatch;

  // Cálculo de gols por time em tempo real
  const teamGoalsMap = useMemo(() => {
    if (!currentMatch || !currentMatch.teams) return {};
    const map: Record<string, number> = {};

    currentMatch.teams.forEach(t => {
      let sumGoals = 0;
      t.players.forEach(p => {
        const st = currentMatch.playerStats[p.id] || { goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };
        sumGoals += (st.goals || 0);
      });
      map[t.id] = sumGoals;
    });

    return map;
  }, [currentMatch]);

  // Se NÃO houver partida selecionada, exibe a listagem normal do Histórico
  if (!selectedMatch || !currentMatch) {
    return (
      <div className="space-y-6 pb-24 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-white uppercase tracking-wider">Histórico de Partidas</h1>
            <p className="text-xs text-slate-400">Consulte partidas finalizadas e visualize a súmula detalhada dos jogos.</p>
          </div>
          <span className="px-3 py-1 rounded-xl bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan font-black text-xs uppercase tracking-wider shadow-[0_0_8px_rgba(0,240,255,0.15)] flex items-center gap-1.5 self-start sm:self-auto">
            ⚽ {activeFormat.toUpperCase()}
          </span>
        </div>

        {!state.history || state.history.length === 0 ? (
          <div className="neon-card text-center py-16 rounded-2xl border border-white/5 space-y-3">
            <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
            <p className="text-white text-sm font-bold uppercase tracking-wider">Nenhuma Partida Finalizada</p>
            <p className="text-slate-500 text-xs max-w-sm mx-auto">
              Assim que uma partida for concluída na aba Estatísticas, ela será arquivada e listada aqui.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.history.map((m) => {
              const formattedDate = new Date(m.date).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              }).toUpperCase();

              let mGoals = 0;
              let mAssists = 0;
              let mCards = 0;
              if (m.teams && m.playerStats) {
                m.teams.forEach(t => {
                  t.players.forEach(p => {
                    const st = m.playerStats[p.id] || { goals: 0, assists: 0, yellowCards: 0, redCards: 0 };
                    mGoals += (st.goals || 0);
                    mAssists += (st.assists || 0);
                    mCards += ((st.yellowCards || 0) + (st.redCards || 0));
                  });
                });
              }

              const sortedTeams = m.teams ? [...m.teams].sort((a, b) => {
                const placeA = m.placements ? m.placements[a.id] || 99 : 99;
                const placeB = m.placements ? m.placements[b.id] || 99 : 99;
                return placeA - placeB;
              }) : [];

              return (
                <div 
                  key={m.id}
                  onClick={() => handleOpenDetails(m)}
                  className="neon-card p-4 rounded-2xl border border-white/10 bg-dark-950 hover:border-cyan-500/40 transition cursor-pointer space-y-3 group select-none shadow-lg"
                >
                  <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider block">
                        {formattedDate}
                      </span>
                      <span className="font-extrabold text-white text-xs uppercase">
                        {m.format} • {m.teams ? m.teams.length : 0} Times
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 group-hover:text-cyan-400 transition-colors">
                      <span className="text-[11px] font-bold">Ver detalhes</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Classificação Resumida dos Times */}
                  <div className="grid grid-cols-2 gap-1.5 py-1">
                    {sortedTeams.map((t, idx) => {
                      const place = m.placements ? m.placements[t.id] || (idx + 1) : (idx + 1);
                      const isFirst = place === 1;
                      const isLast = place === sortedTeams.length;

                      return (
                        <div key={t.id} className="flex items-center justify-between bg-dark-900 px-2.5 py-1.5 rounded-lg border border-white/5 text-xs">
                          <div className="flex items-center gap-2 truncate">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: t.color }}></span>
                            <span className="font-bold text-white truncate">{t.name}</span>
                          </div>
                          <span className={clsx(
                            "font-black text-[10px] px-1.5 py-0.5 rounded",
                            isFirst ? "text-yellow-400 bg-yellow-400/10" : isLast ? "text-red-400 bg-red-400/10" : "text-slate-400 bg-white/5"
                          )}>
                            {place}º
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 border-t border-white/5 pt-2">
                    <div className="flex items-center gap-3">
                      <span>⚽ {mGoals} gols</span>
                      <span>🎯 {mAssists} assist.</span>
                      <span>🟨 {mCards} cart.</span>
                    </div>
                    <span className="text-emerald-400 font-black">
                      {m.totalPlayers || (m.teams ? m.teams.reduce((acc, t) => acc + t.players.length, 0) : 0)} atletas
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // TELA DE DETALHES DA PARTIDA (BOTÃO EDITAR / CORRIGIR DENTRO DO CABEÇALHO)
  // =========================================================================
  return (
    <div className="space-y-4 pb-28 max-w-2xl mx-auto px-1 sm:px-2">
      
      {/* 1. BREADCRUMB: Histórico > Detalhes da Partida */}
      <div className="flex items-center justify-between pt-1 pb-1">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
          <button 
            type="button"
            onClick={handleBackToList}
            className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
          >
            <HistoryIcon className="w-4 h-4 text-cyan-400" />
            <span>Histórico</span>
          </button>
          <span className="text-slate-500 font-normal">&gt;</span>
          <span className="text-slate-200">Detalhes da Partida</span>
        </div>
      </div>

      {/* Mensagem de Sucesso */}
      {saveSuccessMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs text-emerald-400 font-bold flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* 2. LISTAGEM DOS TIMES (BARRA COM BOTÃO EDITAR INTEGRADO) */}
      <div className="space-y-4 pt-1">
        {currentMatch.teams.map((t) => {
          const isCollapsed = teamCollapsedState[t.id] || false;
          const isEditingThisTeam = editingTeamId === t.id;
          const teamGoals = teamGoalsMap[t.id] || 0;

          return (
            <div key={t.id} className="space-y-3">
              
              {/* CABEÇALHO DO TIME (BARRA 60px: NOME | GOLS | EDITAR | EXPANDIR) */}
              <div 
                onClick={() => toggleTeamAccordion(t.id)}
                className={clsx(
                  "min-h-[58px] sm:min-h-[60px] px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl border transition-all duration-200 flex justify-between items-center cursor-pointer select-none shadow-lg",
                  "bg-gradient-to-r from-[#0b0e1b] via-[#090c17] to-[#0b0e1b]",
                  isEditingThisTeam
                    ? "border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
                    : !isCollapsed 
                      ? "border-pink-500/30 shadow-[0_0_15px_rgba(255,0,85,0.08)]" 
                      : "border-white/10 hover:border-white/20"
                )}
              >
                {/* Lado Esquerdo: Ponto colorido + Nome do time */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <span 
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0 shadow-[0_0_10px_rgba(255,0,85,0.5)]" 
                    style={{ backgroundColor: t.color || '#ff0055' }}
                  />
                  <span className="font-bold text-sm sm:text-base text-white uppercase tracking-wider truncate">
                    {t.name}
                  </span>
                </div>

                {/* Lado Direito: Gols + Botão Editar/Salvar + Chevron */}
                <div className="flex items-center gap-2.5 sm:gap-3.5 flex-shrink-0">
                  {/* Total de Gols em Ciano */}
                  <span className="text-cyan-400 font-extrabold text-xs sm:text-sm tracking-wide">
                    {formatGoalsLabel(teamGoals)}
                  </span>

                  {/* BOTÃO EDITAR / CORRIGIR (OU SALVAR) DENTRO DA BARRA */}
                  <button
                    type="button"
                    onClick={(e) => handleToggleEditTeam(t.id, e)}
                    className={clsx(
                      "px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg font-bold text-[10px] sm:text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm select-none",
                      isEditingThisTeam 
                        ? "bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_0_10px_rgba(52,211,153,0.4)]"
                        : "bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400"
                    )}
                  >
                    {isEditingThisTeam ? (
                      <>
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>Salvar</span>
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3 h-3 text-amber-400" />
                        <span className="hidden sm:inline">Editar / Corrigir</span>
                        <span className="sm:hidden">Editar</span>
                      </>
                    )}
                  </button>

                  {/* Chevron de Expansão/Contração */}
                  <div className="text-slate-300">
                    {isCollapsed ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronUp className="w-4 h-4 text-slate-200" />
                    )}
                  </div>
                </div>
              </div>

              {/* LISTA DE CARDS DE JOGADORES (EXPANDIDO) */}
              {!isCollapsed && (
                <div className="space-y-3 pl-0 animate-fadeIn">
                  
                  {/* Aviso discreto de modo correção ativo no time com botão de cancelar */}
                  {isEditingThisTeam && (
                    <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between gap-2 animate-fadeIn">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                        <span className="text-[11px] font-black text-amber-400 uppercase tracking-wider">
                          Modo Correção: {t.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCancelEditTeam(t.id)}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[10px] font-bold transition cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}

                  {t.players.map((p) => {
                    const st = currentMatch.playerStats[p.id] || { 
                      goals: 0, 
                      assists: 0, 
                      yellowCards: 0, 
                      blueCards: 0, 
                      redCards: 0 
                    };
                    const isMensalista = p.category?.toLowerCase() === 'mensalista';
                    const posStyle = getPositionStyle(p.position);
                    const displayName = p.name ? p.name.split(' ')[0] : 'Jogador';

                    return (
                      <div 
                        key={p.id}
                        className="w-full min-h-[145px] p-3.5 sm:p-4 rounded-2xl border border-white/10 bg-[#090d1c] shadow-md flex flex-col justify-between gap-3"
                      >
                        {/* Linha Superior: Foto circular + Nome + Posição | Categoria */}
                        <div className="flex items-center gap-3.5">
                          <div className="w-[52px] h-[52px] rounded-full border border-white/15 overflow-hidden flex-shrink-0 bg-dark-800 shadow">
                            <img 
                              src={p.photo || DEFAULT_PLAYER_PHOTO} 
                              alt={p.name} 
                              className="w-full h-full object-cover" 
                            />
                          </div>
                          
                          <div className="space-y-0.5 min-w-0">
                            <span className="font-bold text-white text-[16px] sm:text-[17px] leading-tight block truncate">
                              {displayName}
                            </span>
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className={clsx("font-bold capitalize", posStyle.text)}>
                                {p.position || 'Goleiro'}
                              </span>
                              <span className="text-slate-600 font-normal">|</span>
                              <span className={clsx(
                                "font-bold text-[11px] uppercase tracking-wider",
                                isMensalista ? "text-emerald-400" : "text-orange-500"
                              )}>
                                {isMensalista ? 'MENSALISTA' : 'DIARISTA'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Linha Inferior: 5 Estatísticas Numéricas (GOL, AST, AMR, AZL, VRM) */}
                        <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-1 border-t border-white/5">
                          
                          {/* 1. GOL */}
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider flex items-center justify-center gap-1">
                              ⚽ GOL
                            </span>
                            <div className="w-full max-w-[56px] h-[44px] rounded-[10px] bg-[#060913] border border-cyan-500/60 shadow-[0_0_8px_rgba(6,182,212,0.15)] flex items-center justify-center">
                              {isEditingThisTeam ? (
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.goals || 0}
                                  onChange={(e) => handleEditStatChange(p.id, 'goals', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-base focus:outline-none"
                                />
                              ) : (
                                <span className="font-bold text-white text-base">
                                  {st.goals || 0}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 2. AST (Assistência) */}
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider flex items-center justify-center gap-1">
                              👟 AST
                            </span>
                            <div className="w-full max-w-[56px] h-[44px] rounded-[10px] bg-[#060913] border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.1)] flex items-center justify-center">
                              {isEditingThisTeam ? (
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.assists || 0}
                                  onChange={(e) => handleEditStatChange(p.id, 'assists', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-base focus:outline-none"
                                />
                              ) : (
                                <span className="font-bold text-white text-base">
                                  {st.assists || 0}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 3. AMR (Cartão Amarelo) */}
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[10px] font-black text-yellow-400 uppercase tracking-wider flex items-center justify-center gap-1">
                              ■ AMR
                            </span>
                            <div className="w-full max-w-[56px] h-[44px] rounded-[10px] bg-[#060913] border border-yellow-400/50 shadow-[0_0_8px_rgba(250,204,21,0.15)] flex items-center justify-center">
                              {isEditingThisTeam ? (
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.yellowCards || 0}
                                  onChange={(e) => handleEditStatChange(p.id, 'yellowCards', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-base focus:outline-none"
                                />
                              ) : (
                                <span className="font-bold text-white text-base">
                                  {st.yellowCards || 0}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 4. AZL (Cartão Azul) */}
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[10px] font-black text-blue-500 uppercase tracking-wider flex items-center justify-center gap-1">
                              ■ AZL
                            </span>
                            <div className="w-full max-w-[56px] h-[44px] rounded-[10px] bg-[#060913] border border-blue-500/50 shadow-[0_0_8px_rgba(59,130,246,0.15)] flex items-center justify-center">
                              {isEditingThisTeam ? (
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.blueCards || 0}
                                  onChange={(e) => handleEditStatChange(p.id, 'blueCards', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-base focus:outline-none"
                                />
                              ) : (
                                <span className="font-bold text-white text-base">
                                  {st.blueCards || 0}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 5. VRM (Cartão Vermelho) */}
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[10px] font-black text-red-500 uppercase tracking-wider flex items-center justify-center gap-1">
                              ■ VRM
                            </span>
                            <div className="w-full max-w-[56px] h-[44px] rounded-[10px] bg-[#060913] border border-red-500/50 shadow-[0_0_8px_rgba(239,68,68,0.15)] flex items-center justify-center">
                              {isEditingThisTeam ? (
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.redCards || 0}
                                  onChange={(e) => handleEditStatChange(p.id, 'redCards', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-base focus:outline-none"
                                />
                              ) : (
                                <span className="font-bold text-white text-base">
                                  {st.redCards || 0}
                                </span>
                              )}
                            </div>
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

    </div>
  );
};

export default History;
