import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { matchService } from '../services/matchService';
import { 
  Play, 
  Calendar, 
  Clock, 
  Users, 
  Trophy, 
  ChevronDown, 
  ChevronRight, 
  Check, 
  Save, 
  Flame, 
  Award, 
  CircleDot, 
  DollarSign, 
  AlertTriangle 
} from 'lucide-react';
import clsx from 'clsx';
import { getPositionStyle } from '../utils/positionColors';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

const Statistics: React.FC = () => {
  const { state, updateState } = useAppContext();
  const { currentOrganization } = useOrganization();
  const organizationId = currentOrganization?.id;
  const navigate = useNavigate();

  const match = state.currentActiveMatchStats;

  // Estado dos acordeões dos times (expandidos por padrão)
  const [collapsedTeams, setCollapsedTeams] = useState<Record<string, boolean>>({});
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);

  const isFirstRender = useRef(true);

  // Inicializar placements se faltar algum time
  useEffect(() => {
    if (match && match.teams) {
      let needsUpdate = false;
      const newPlacements = { ...match.placements };
      match.teams.forEach((t, idx) => {
        if (!newPlacements[t.id]) {
          newPlacements[t.id] = idx + 1;
          needsUpdate = true;
        }
      });
      if (needsUpdate) {
        updateState({
          currentActiveMatchStats: {
            ...match,
            placements: newPlacements
          }
        });
      }
    }
  }, [match?.id]);

  // Debounced Autosave
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!match) return;

    setSaveStatus('saving');
    // Salvar no Supabase
    matchService.saveMatchToSupabase(match, organizationId);
    
    const timer = setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }, 600);

    return () => clearTimeout(timer);
  }, [match?.playerStats, match?.placements]);

  // Totais e Destaques Derivados
  const { totalGoals, totalAssists, totalYellowCards, teamScores, topScorers, topAssists } = useMemo(() => {
    if (!match || !match.teams || match.teams.length === 0) {
      return {
        totalGoals: 0,
        totalAssists: 0,
        totalYellowCards: 0,
        totalBlueCards: 0,
        totalRedCards: 0,
        teamScores: {},
        topScorers: [],
        topAssists: []
      };
    }

    let goals = 0;
    let assists = 0;
    let yellow = 0;
    let blue = 0;
    let red = 0;

    const scores: Record<string, { goals: number; assists: number; yellow: number; blue: number; red: number }> = {};
    const playerTotals: { id: string; name: string; goals: number; assists: number }[] = [];

    match.teams.forEach(t => {
      let tGoals = 0;
      let tAssists = 0;
      let tYellow = 0;
      let tBlue = 0;
      let tRed = 0;

      t.players.forEach(p => {
        const st = match.playerStats[p.id] || { goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };
        const pGoals = st.goals || 0;
        const pAssists = st.assists || 0;
        const pYellow = st.yellowCards || 0;
        const pBlue = st.blueCards || 0;
        const pRed = st.redCards || 0;

        goals += pGoals;
        assists += pAssists;
        yellow += pYellow;
        blue += pBlue;
        red += pRed;

        tGoals += pGoals;
        tAssists += pAssists;
        tYellow += pYellow;
        tBlue += pBlue;
        tRed += pRed;

        playerTotals.push({
          id: p.id,
          name: p.name,
          goals: pGoals,
          assists: pAssists
        });
      });

      scores[t.id] = { goals: tGoals, assists: tAssists, yellow: tYellow, blue: tBlue, red: tRed };
    });

    // Artilheiros
    const maxG = Math.max(0, ...playerTotals.map(p => p.goals));
    const scorers = maxG > 0 ? playerTotals.filter(p => p.goals === maxG) : [];

    // Garçons (Assistências)
    const maxA = Math.max(0, ...playerTotals.map(p => p.assists));
    const assistLeaders = maxA > 0 ? playerTotals.filter(p => p.assists === maxA) : [];

    return {
      totalGoals: goals,
      totalAssists: assists,
      totalYellowCards: yellow,
      totalBlueCards: blue,
      totalRedCards: red,
      teamScores: scores,
      topScorers: scorers,
      topAssists: assistLeaders
    };
  }, [match?.playerStats, match?.teams]);

  if (!match || !match.teams || match.teams.length === 0) {
    return (
      <div className="space-y-6 pb-20">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider">Estatísticas da Partida</h1>
          <p className="text-xs text-slate-400">Lance as ações dos jogadores durante o jogo em tempo real.</p>
        </div>
        <div className="neon-card text-center py-16 rounded-2xl border border-white/5 space-y-4">
          <div className="w-16 h-16 rounded-full bg-blue-600/10 border border-blue-500/20 mx-auto flex items-center justify-center text-blue-400">
            <Play className="w-8 h-8 ml-1" />
          </div>
          <p className="text-white text-base font-black uppercase tracking-wider">Nenhuma Partida em Andamento</p>
          <p className="text-slate-400 text-xs max-w-md mx-auto">
            Acesse a aba <strong>Partida</strong> para selecionar os atletas, montar as equipes e clicar em <strong>Confirmar Times</strong>.
          </p>
          <button 
            onClick={() => navigate('/matches')}
            className="mt-4 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer"
          >
            Ir para Criar Partida
          </button>
        </div>
      </div>
    );
  }

  const toggleTeamAccordion = (teamId: string) => {
    setCollapsedTeams(prev => ({
      ...prev,
      [teamId]: !prev[teamId]
    }));
  };

  // Atualização direta por input numérico
  const handleStatChange = (playerId: string, field: 'goals' | 'assists' | 'yellowCards' | 'blueCards' | 'redCards', valStr: string) => {
    const currentStats = match.playerStats[playerId] || {
      playerId,
      goals: 0,
      assists: 0,
      yellowCards: 0,
      blueCards: 0,
      redCards: 0
    };

    let newValue = parseInt(valStr, 10);
    if (isNaN(newValue) || newValue < 0) {
      newValue = 0;
    }

    updateState({
      currentActiveMatchStats: {
        ...match,
        playerStats: {
          ...match.playerStats,
          [playerId]: {
            ...currentStats,
            [field]: newValue
          }
        },
        updatedAt: new Date().toISOString()
      }
    });
  };

  // Alteração de Classificação
  const handlePlacementSelect = (teamId: string, newPlace: number) => {
    const currentPlacements = { ...match.placements };
    
    // Troca suave se outro time já tiver essa colocação
    const previousOwner = Object.keys(currentPlacements).find(tId => currentPlacements[tId] === newPlace);
    const currentTeamPlace = currentPlacements[teamId] || 1;

    if (previousOwner && previousOwner !== teamId) {
      currentPlacements[previousOwner] = currentTeamPlace;
    }

    currentPlacements[teamId] = newPlace;

    updateState({
      currentActiveMatchStats: {
        ...match,
        placements: currentPlacements,
        updatedAt: new Date().toISOString()
      }
    });
    setValidationError(null);
  };

  // Salvar Progresso Manual
  const handleSaveProgress = () => {
    setSaveStatus('saving');
    matchService.saveMatchToSupabase(match, organizationId);
    setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }, 400);
  };

  // Finalizar Partida
  const handleFinishMatch = async () => {
    if (isFinishing) return;

    // Validar se há colocações duplicadas
    const usedPlaces = new Set<number>();
    for (const t of match.teams) {
      const place = match.placements[t.id];
      if (!place) {
        setValidationError(`Por favor, defina a classificação do time ${t.name}.`);
        return;
      }
      if (usedPlaces.has(place)) {
        setValidationError('Existem times com a mesma colocação na classificação final.');
        return;
      }
      usedPlaces.add(place);
    }

    const confirmText = "Finalizar esta partida?\n\nAs estatísticas serão consolidadas no banco de dados e a partida será enviada para o Histórico.\n\nVocê ainda poderá fazer correções posteriormente pelo Histórico.";
    if (!confirm(confirmText)) return;

    setIsFinishing(true);

    try {
      // 1. Atualizar status para finished
      const finalizedMatch = {
        ...match,
        status: 'finished' as const,
        updatedAt: new Date().toISOString()
      };

      // 2. Persistir no Supabase
      await matchService.saveMatchToSupabase(finalizedMatch, organizationId);

      // 3. Salvar no histórico
      const existingHistory = state.history || [];
      const updatedHistory = [finalizedMatch, ...existingHistory.filter(h => h.id !== match.id)];

      // 4. Recalcular os totais dos jogadores diretamente a partir do histórico (fonte única)
      const updatedPlayers = matchService.recalculatePlayerTotalsFromHistory(state.players, updatedHistory);

      updateState({
        players: updatedPlayers,
        history: updatedHistory,
        currentActiveMatchStats: null,
        formedTeams: [],
        selectedPlayerIds: []
      });

      navigate('/history');
    } catch (e) {
      console.error("Erro ao finalizar partida:", e);
      setIsFinishing(false);
      alert("Ocorreu um erro ao salvar a partida. Tente novamente.");
    }
  };

  const formattedDate = new Date(match.date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const formattedTime = new Date(match.date).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="space-y-6 pb-24 max-w-5xl mx-auto">
      
      {/* CARD 1: PARTIDA EM ANDAMENTO */}
      <div className="neon-card rounded-2xl p-5 border border-neon-cyan/30 space-y-4 bg-gradient-to-b from-[#080b14] to-dark-950 relative overflow-hidden shadow-[0_0_25px_rgba(0,240,255,0.08)]">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neon-green/10 border border-neon-green/30 text-neon-green text-[10px] font-black uppercase tracking-wider shadow-[0_0_10px_rgba(0,255,136,0.2)] animate-pulse">
                <CircleDot className="w-3 h-3" />
                Em Andamento
              </span>
              <span className="text-xs font-bold text-slate-400">
                {match.format} • {match.teams.length} Times
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-white uppercase tracking-wider">
              {match.location || 'Arena Ouro Preto'}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 font-medium">
            <div className="flex items-center gap-1.5 bg-dark-900 px-3 py-1.5 rounded-xl border border-white/5">
              <Calendar className="w-3.5 h-3.5 text-neon-cyan" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-dark-900 px-3 py-1.5 rounded-xl border border-white/5">
              <Clock className="w-3.5 h-3.5 text-neon-cyan" />
              <span>{formattedTime}</span>
            </div>
          </div>
        </div>

        {/* Resumo Rápido de Participantes & Financeiro dos Diaristas */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/5">
          <div className="bg-dark-900/60 p-2.5 rounded-xl border border-white/5 flex items-center gap-2.5">
            <Users className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Atletas</span>
              <span className="text-xs font-black text-white">{match.totalPlayers || match.teams.reduce((acc, t) => acc + t.players.length, 0)}</span>
            </div>
          </div>

          <div className="bg-dark-900/60 p-2.5 rounded-xl border border-white/5 flex items-center gap-2.5">
            <DollarSign className="w-4 h-4 text-neon-orange" />
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Diaristas</span>
              <span className="text-xs font-black text-neon-orange">{match.diaristasCount || 0} atletas</span>
            </div>
          </div>

          <div className="bg-dark-900/60 p-2.5 rounded-xl border border-white/5 flex items-center gap-2.5">
            <Award className="w-4 h-4 text-neon-green" />
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Diárias</span>
              <span className="text-xs font-black text-neon-green">R$ {(match.diaristasTotalValue || 0).toFixed(2).replace('.', ',')}</span>
            </div>
          </div>

          <div className="bg-dark-900/60 p-2.5 rounded-xl border border-white/5 flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-neon-cyan" />
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Gols Totais</span>
              <span className="text-xs font-black text-neon-cyan">{totalGoals} gols</span>
            </div>
          </div>
        </div>
      </div>

      {/* CARD 2: CARDS DOS TIMES COM ACORDEÃO E CONTROLES RÁPIDOS */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-1">
          <h2 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Trophy className="w-4 h-4 text-neon-cyan" />
            Lançamento de Estatísticas dos Times
          </h2>
          {saveStatus === 'saving' && (
            <span className="text-[11px] text-neon-cyan font-bold flex items-center gap-1.5 animate-pulse">
              <Save className="w-3.5 h-3.5" /> Salvando...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="text-[11px] text-neon-green font-bold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> Alterações salvas
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4">
          {match.teams.map((t) => {
            const isCollapsed = collapsedTeams[t.id] || false;
            const score = teamScores[t.id] || { goals: 0, assists: 0, yellow: 0, blue: 0, red: 0 };

            return (
              <div key={t.id} className="neon-card rounded-2xl overflow-hidden border border-white/10 bg-dark-950">
                {/* Cabeçalho do Time (Área Clicável Inteira) */}
                <div 
                  onClick={() => toggleTeamAccordion(t.id)}
                  className="bg-dark-900/90 p-3.5 sm:p-4 flex justify-between items-center cursor-pointer border-b border-white/5 hover:bg-white/5 transition select-none"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-3.5 h-3.5 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.4)]" style={{ backgroundColor: t.color }}></span>
                    <div>
                      <span className="font-black text-white text-sm sm:text-base uppercase tracking-wider">{t.name}</span>
                      <span className="text-[10px] text-slate-500 font-bold block sm:inline sm:ml-2">
                        {t.players.length} jogadores
                      </span>
                    </div>
                  </div>

                  {/* Placar do Time & Indicador */}
                  <div className="flex items-center gap-3">
                    <div className="flex flex-wrap items-center justify-end gap-2 bg-dark-950 px-2 sm:px-3 py-1 rounded-xl border border-white/10 max-w-[150px] sm:max-w-none">
                      <span className="text-xs font-black text-white" title="Gols">⚽ {score.goals}</span>
                      <span className="text-slate-600 text-xs">|</span>
                      <span className="text-xs font-bold text-slate-400" title="Assistências">🎯 {score.assists}</span>
                      {(score.yellow > 0 || score.blue > 0 || score.red > 0) && (
                        <span className="text-slate-600 text-xs">|</span>
                      )}
                      {score.yellow > 0 && <span className="text-xs font-bold text-amber-400" title="Amarelos">🟨 {score.yellow}</span>}
                      {score.blue > 0 && <span className="text-xs font-bold text-blue-500" title="Azuis">🟦 {score.blue}</span>}
                      {score.red > 0 && <span className="text-xs font-bold text-red-500" title="Vermelhos">🟥 {score.red}</span>}
                    </div>
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Lista de Jogadores do Time (se não estiver recolhido) */}
                {!isCollapsed && (
                  <div className="p-3 sm:p-4 space-y-2.5 bg-[#070710]">
                    {t.players.map((p) => {
                      const st = match.playerStats[p.id] || { goals: 0, assists: 0, yellowCards: 0, redCards: 0 };
                      const isMensalista = p.category?.toLowerCase() === 'mensalista';
                      const posStyle = getPositionStyle(p.position);
                      const firstName = p.name ? p.name.split(' ')[0] : 'Jogador';

                      return (
                        <div 
                          key={p.id}
                          className="bg-[#0b0b14] p-2.5 sm:p-3 rounded-xl border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-white/15 transition"
                        >
                          {/* Dados do Jogador */}
                          <div className="flex items-center gap-3 min-w-[170px]">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/10 overflow-hidden flex-shrink-0 bg-dark-800">
                              <img src={p.photo || DEFAULT_PLAYER_PHOTO} alt={p.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-white text-xs sm:text-sm truncate">{firstName}</span>
                                <span className={clsx("text-[8px] font-bold uppercase", isMensalista ? "text-neon-green" : "text-neon-orange")}>
                                  • {isMensalista ? 'Mensalista' : 'Diarista'}
                                </span>
                              </div>
                              <span className={clsx("text-[9px] font-bold capitalize block", posStyle.text)}>
                                {p.position || 'Sem posição'}
                              </span>
                            </div>
                          </div>

                          {/* Linha Inferior: 5 Estatísticas Numéricas (GOL, AST, AMR, AZL, VRM) */}
                          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-white/5 w-full sm:w-auto mt-2 sm:mt-0">
                            
                            {/* 1. GOL */}
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider flex items-center justify-center gap-1">
                                ⚽ GOL
                              </span>
                              <div className="w-full sm:w-[56px] h-[40px] rounded-xl bg-[#060913] border border-cyan-500/60 shadow-[0_0_8px_rgba(6,182,212,0.15)] flex items-center justify-center">
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.goals || 0}
                                  onChange={(e) => handleStatChange(p.id, 'goals', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-sm focus:outline-none"
                                />
                              </div>
                            </div>

                            {/* 2. AST (Assistência) */}
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider flex items-center justify-center gap-1">
                                👟 AST
                              </span>
                              <div className="w-full sm:w-[56px] h-[40px] rounded-xl bg-[#060913] border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.1)] flex items-center justify-center">
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.assists || 0}
                                  onChange={(e) => handleStatChange(p.id, 'assists', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-sm focus:outline-none"
                                />
                              </div>
                            </div>

                            {/* 3. AMR (Cartão Amarelo) */}
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-black text-yellow-400 uppercase tracking-wider flex items-center justify-center gap-1">
                                ■ AMR
                              </span>
                              <div className="w-full sm:w-[56px] h-[40px] rounded-xl bg-[#060913] border border-yellow-400/50 shadow-[0_0_8px_rgba(250,204,21,0.15)] flex items-center justify-center">
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.yellowCards || 0}
                                  onChange={(e) => handleStatChange(p.id, 'yellowCards', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-sm focus:outline-none"
                                />
                              </div>
                            </div>

                            {/* 4. AZL (Cartão Azul) */}
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-black text-blue-400 uppercase tracking-wider flex items-center justify-center gap-1">
                                ■ AZL
                              </span>
                              <div className="w-full sm:w-[56px] h-[40px] rounded-xl bg-[#060913] border border-blue-500/50 shadow-[0_0_8px_rgba(59,130,246,0.15)] flex items-center justify-center">
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.blueCards || 0}
                                  onChange={(e) => handleStatChange(p.id, 'blueCards', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-sm focus:outline-none"
                                />
                              </div>
                            </div>

                            {/* 5. VRM (Cartão Vermelho) */}
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-black text-red-500 uppercase tracking-wider flex items-center justify-center gap-1">
                                ■ VRM
                              </span>
                              <div className="w-full sm:w-[56px] h-[40px] rounded-xl bg-[#060913] border border-red-500/50 shadow-[0_0_8px_rgba(239,68,68,0.15)] flex items-center justify-center">
                                <input 
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  value={st.redCards || 0}
                                  onChange={(e) => handleStatChange(p.id, 'redCards', e.target.value)}
                                  className="w-full h-full bg-transparent text-center font-bold text-white text-sm focus:outline-none"
                                />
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

      {/* CARD 3: RESULTADO DOS TIMES (CLASSIFICAÇÃO) */}
      <div className="neon-card p-4 sm:p-5 rounded-2xl border border-white/10 space-y-4 bg-dark-950">
        <div className="border-b border-white/10 pb-2 flex justify-between items-center">
          <div>
            <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-400" />
              Resultado dos Times (Classificação Final)
            </h2>
            <p className="text-[11px] text-slate-400">Defina a colocação oficial de cada equipe na partida.</p>
          </div>
        </div>

        {validationError && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: match.teams.length }, (_, k) => k + 1).map((placeNum) => {
            const medal = placeNum === 1 ? '🥇 1º Lugar' : placeNum === 2 ? '🥈 2º Lugar' : placeNum === 3 ? '🥉 3º Lugar' : `4º Lugar (RB)`;
            const isRB = placeNum === match.teams.length;

            // Encontra qual time está associado a esta colocação
            const assignedTeam = match.teams.find(t => (match.placements[t.id] || 1) === placeNum);

            return (
              <div 
                key={placeNum} 
                className={clsx(
                  "p-3 rounded-xl border flex justify-between items-center gap-3 transition",
                  isRB ? "bg-red-950/20 border-red-500/20" : "bg-dark-900 border-white/5"
                )}
              >
                <div className="space-y-0.5">
                  <span className={clsx("font-black text-xs block", isRB ? "text-red-400" : "text-white")}>
                    {medal}
                  </span>
                  {isRB && <span className="text-[9px] font-bold text-red-500 uppercase">Ralabosta</span>}
                </div>

                <select 
                  value={assignedTeam?.id || ''}
                  onChange={(e) => handlePlacementSelect(e.target.value, placeNum)}
                  className="bg-dark-950 text-white font-black border border-white/15 p-2 rounded-lg text-xs focus:outline-none focus:border-neon-cyan"
                >
                  <option value="" disabled>Selecionar Time</option>
                  {match.teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* CARD 4: RESUMO GERAL DA PARTIDA E DESTAQUES */}
      <div className="neon-card p-4 sm:p-5 rounded-2xl border border-white/10 space-y-4 bg-dark-950">
        <h2 className="text-sm font-black text-white uppercase tracking-wider border-b border-white/10 pb-2 flex items-center gap-2">
          <Award className="w-4 h-4 text-neon-cyan" />
          Resumo da Partida
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="bg-dark-900 p-3 rounded-xl border border-white/5">
            <span className="text-xl font-black text-neon-cyan block">{totalGoals}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Gols</span>
          </div>
          <div className="bg-dark-900 p-3 rounded-xl border border-white/5">
            <span className="text-xl font-black text-white block">{totalAssists}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Assistências</span>
          </div>
          <div className="bg-dark-900 p-3 rounded-xl border border-white/5">
            <span className="text-xl font-black text-amber-400 block">{totalYellowCards}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Cartões</span>
          </div>
          <div className="bg-dark-900 p-3 rounded-xl border border-white/5">
            <span className="text-xl font-black text-neon-green block">R$ {(match.diaristasTotalValue || 0).toFixed(2).replace('.', ',')}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Diárias</span>
          </div>
        </div>

        {/* Destaques Individuais (Artilheiro e Mais Assistências) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="bg-dark-900 p-3 rounded-xl border border-white/5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold">
              ⚽
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Artilheiro da Partida</span>
              <span className="text-xs font-black text-white">
                {topScorers.length > 0 
                  ? `${topScorers.map(s => s.name.split(' ')[0]).join(', ')} (${topScorers[0].goals} gols)` 
                  : 'Nenhum gol registrado'}
              </span>
            </div>
          </div>

          <div className="bg-dark-900 p-3 rounded-xl border border-white/5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold">
              🎯
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Mais Assistências</span>
              <span className="text-xs font-black text-white">
                {topAssists.length > 0 
                  ? `${topAssists.map(s => s.name.split(' ')[0]).join(', ')} (${topAssists[0].assists} assist.)` 
                  : 'Nenhuma assistência'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTÕES FINAIS: SALVAR PROGRESSO & FINALIZAR PARTIDA */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button 
          type="button"
          onClick={handleSaveProgress}
          className="p-3.5 bg-dark-900 hover:bg-dark-850 border border-white/10 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer flex-1"
        >
          <Save className="w-4 h-4 text-neon-cyan" />
          Salvar Progresso
        </button>

        <button 
          type="button"
          onClick={handleFinishMatch}
          disabled={isFinishing}
          className="p-4 bg-neon-green hover:bg-emerald-400 text-slate-950 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer flex-1 shadow-[0_0_20px_rgba(0,255,136,0.3)] disabled:opacity-50"
        >
          <Check className="w-5 h-5 stroke-[3]" />
          {isFinishing ? 'Finalizando...' : 'Finalizar Partida'}
        </button>
      </div>

    </div>
  );
};

export default Statistics;
