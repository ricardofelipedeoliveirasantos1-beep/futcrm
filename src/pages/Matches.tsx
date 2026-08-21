import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { playerService } from '../services/playerService';
import { matchService } from '../services/matchService';
import { DEV_TEST_PLAYERS } from '../data/devTestPlayers';
import type { MatchFormat, LegacyPlayer, Player, MatchStats } from '../types';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

// Extended Player with runtime role assignment
interface AssignedPlayer extends Player {
  assignedRole?: 'goleiro' | 'zagueiro' | 'meia' | 'atacante';
}

const mapToLegacyPlayer = (p: AssignedPlayer): LegacyPlayer => ({
  id: p.id,
  name: p.name,
  nickname: p.nickname || '',
  position: (p.position as any) || 'goleiro',
  category: (p.category as any) || 'mensalista',
  value: p.daily_value || 0,
  photo: p.photo_url || undefined,
  matches: 0,
  goals: 0,
  assists: 0,
  yellowCards: 0,
  blueCards: 0,
  redCards: 0,
});

const Matches: React.FC = () => {
  const { state, updateState } = useAppContext();
  const { currentOrganization } = useOrganization();
  const organizationId = currentOrganization?.id;
  const navigate = useNavigate();

  // Core loading/players states
  const [realPlayers, setRealPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePositionFilter, setActivePositionFilter] = useState('goleiro');

  // Step state: 'select' (selecting players) or 'teams' (drawing/organizing teams)
  const [step, setStep] = useState<'select' | 'teams'>('select');
  const [confirmedPlayers, setConfirmedPlayers] = useState<AssignedPlayer[]>([]);
  const [draftTeams, setDraftTeams] = useState<{ id: string; name: string; color: string; players: AssignedPlayer[] }[]>([]);
  const [drawMode, setDrawMode] = useState<'manual' | 'balanced' | null>(null);

  // Manual/Swap states
  const [activeManualPlayerId, setActiveManualPlayerId] = useState<string | null>(null);
  const [swapOriginPlayerId, setSwapOriginPlayerId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [collapsedTeams, setCollapsedTeams] = useState<Record<string, boolean>>({});

  // Colors mapping
  const posNames: Record<string, string> = { goleiro: 'GOLEIROS', zagueiro: 'ZAGUEIROS', lateral: 'LATERAIS', volante: 'VOLANTES', meia: 'MEIAS', atacante: 'ATACANTES', ala: 'ALAS', pivo: 'PIVÔS' };
  const posColors: Record<string, string> = {
    goleiro: 'text-amber-400',
    zagueiro: 'text-red-500',
    lateral: 'text-orange-500',
    volante: 'text-purple-500',
    meia: 'text-fuchsia-400',
    ala: 'text-sky-400',
    atacante: 'text-blue-500',
    pivo: 'text-pink-400'
  };

  useEffect(() => {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    const fetchPlayers = async () => {
      try {
        setLoading(true);
        const data = await playerService.getPlayers(organizationId);
        let allPlayers = data;
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (import.meta.env.DEV || isLocal) {
          allPlayers = [...data, ...DEV_TEST_PLAYERS];
        }
        setRealPlayers(allPlayers);
      } catch (err) {
        console.error('Erro ao carregar jogadores na partida', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlayers();
  }, [organizationId]);

  const handleFormatSelect = (fmt: MatchFormat) => {
    updateState({ currentFormat: fmt });
    if (fmt === 'Fut11') {
      updateState({ currentTeamCount: 2 });
    }
  };

  const getActivePositions = (fmt: MatchFormat) => {
    if (fmt === 'Fut5') return ['goleiro', 'zagueiro', 'ala', 'pivo'];
    return ['goleiro', 'zagueiro', 'lateral', 'volante', 'meia', 'ala', 'atacante'];
  };

  const getMappedPosition = (playerPos: string | null, fmt: MatchFormat) => {
    const p = (playerPos || 'goleiro').toLowerCase();
    if (fmt === 'Fut5') {
      if (p === 'goleiro') return 'goleiro';
      if (p === 'zagueiro') return 'zagueiro';
      if (p === 'lateral' || p === 'meia' || p === 'volante' || p === 'ala') return 'ala';
      if (p === 'atacante') return 'pivo';
      return 'ala';
    }
    return p;
  };

  const activePositions = getActivePositions(state.currentFormat);

  useEffect(() => {
    if (!activePositions.includes(activePositionFilter)) {
      setActivePositionFilter(activePositions[0]);
    }
  }, [state.currentFormat, activePositionFilter, activePositions]);

  const filteredPlayersByPosition = useMemo(() => {
    return realPlayers
      .filter(p => getMappedPosition(p.position, state.currentFormat) === activePositionFilter)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  }, [realPlayers, activePositionFilter, state.currentFormat]);

  const togglePlayerSelection = (id: string) => {
    const isSelected = state.selectedPlayerIds.includes(id);
    if (isSelected) {
      updateState({ selectedPlayerIds: state.selectedPlayerIds.filter(pId => pId !== id) });
    } else {
      updateState({ selectedPlayerIds: [...state.selectedPlayerIds, id] });
    }
  };

  const selectedRealPlayers = realPlayers.filter(p => state.selectedPlayerIds.includes(p.id));
  const selectedDiaristas = selectedRealPlayers.filter(p => p.category?.toLowerCase() === 'diarista');
  const totalDiaristasValue = selectedDiaristas.reduce((acc, p) => acc + (p.daily_value || 0), 0);

  // Confirm Players Step
  const handleConfirmPlayers = () => {
    if (selectedRealPlayers.length === 0) {
      alert('Selecione pelo menos alguns jogadores.');
      return;
    }
    setConfirmedPlayers(selectedRealPlayers.map(p => ({ ...p })));
    setStep('teams');
    setDrawMode(null);
    setDraftTeams([]);
    setValidationError(null);
  };

  // Helper to categorize/normalize positions
  const getNormalizedRole = (pos: string | null): 'goleiro' | 'zagueiro' | 'meia' | 'atacante' | 'ala' => {
    const p = (pos || 'goleiro').toLowerCase();
    if (p === 'goleiro') return 'goleiro';
    if (p === 'zagueiro' || p === 'lateral') return 'zagueiro';
    if (p === 'meia' || p === 'volante') return 'meia';
    if (p === 'atacante') return 'atacante';
    if (p === 'ala') return 'ala';
    return 'meia';
  };

  // Sorteio Equilibrado por Posição (Serpentina) - Flexibilizado (Posição é preferência)
  const handleBalancedDraw = () => {
    setValidationError(null);
    const N = state.currentTeamCount;

    // Apenas validar a quantidade total de jogadores (exatamente 7 por time para Fut7)
    const targetTotal = N * 7;
    if (confirmedPlayers.length !== targetTotal) {
      setValidationError(`Quantidade de jogadores selecionada incorreta. Para ${N} times no Fut7, selecione exatamente ${targetTotal} jogadores (atualmente selecionados: ${confirmedPlayers.length}).`);
      return;
    }

    // Categorizar jogadores confirmados pelas posições originais preferidas
    const goleiros = confirmedPlayers.filter(p => getNormalizedRole(p.position) === 'goleiro');
    const defensores = confirmedPlayers.filter(p => getNormalizedRole(p.position) === 'zagueiro');
    const meias = confirmedPlayers.filter(p => getNormalizedRole(p.position) === 'meia');
    const atacantes = confirmedPlayers.filter(p => getNormalizedRole(p.position) === 'atacante');
    const alas = confirmedPlayers.filter(p => getNormalizedRole(p.position) === 'ala');

    // Embaralhar as listas antes de distribuir
    const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
    const shufGols = shuffle(goleiros);
    const shufDefs = shuffle(defensores);
    const shufMeis = shuffle(meias);
    const shufAtas = shuffle(atacantes);
    const shufAlas = shuffle(alas);

    // Preparar os times vazios
    const tempTeams = Array.from({ length: N }, (_, idx) => ({
      id: `team-${Date.now()}-${idx}`,
      name: state.customTeamNames[idx] || `Time ${idx + 1}`,
      color: state.teamColors[idx] || (idx === 0 ? '#3b82f6' : idx === 1 ? '#ef4444' : idx === 2 ? '#10b981' : '#f59e0b'),
      players: [] as AssignedPlayer[]
    }));

    // Etapa 1: Distribuir posições preferidas nos slots ideais
    let golIdx = 0;
    let defIdx = 0;
    let meiIdx = 0;
    let ataIdx = 0;

    // Goleiros (1 slot por time)
    for (let t = 0; t < N; t++) {
      if (golIdx < shufGols.length) {
        const p = shufGols[golIdx++];
        p.assignedRole = 'goleiro';
        tempTeams[t].players.push(p);
      }
    }

    // Defensores (2 slots por time - serpentina)
    for (let r = 0; r < 2; r++) {
      const order = r % 2 === 0 ? Array.from({ length: N }, (_, i) => i) : Array.from({ length: N }, (_, i) => N - 1 - i);
      for (let t of order) {
        if (defIdx < shufDefs.length) {
          const p = shufDefs[defIdx++];
          p.assignedRole = 'zagueiro';
          tempTeams[t].players.push(p);
        }
      }
    }

    // Meias (2 slots por time - serpentina)
    for (let r = 0; r < 2; r++) {
      const order = r % 2 === 0 ? Array.from({ length: N }, (_, i) => i) : Array.from({ length: N }, (_, i) => N - 1 - i);
      for (let t of order) {
        if (meiIdx < shufMeis.length) {
          const p = shufMeis[meiIdx++];
          p.assignedRole = 'meia';
          tempTeams[t].players.push(p);
        }
      }
    }

    // Atacantes (2 slots por time - serpentina)
    for (let r = 0; r < 2; r++) {
      const order = r % 2 === 0 ? Array.from({ length: N }, (_, i) => i) : Array.from({ length: N }, (_, i) => N - 1 - i);
      for (let t of order) {
        if (ataIdx < shufAtas.length) {
          const p = shufAtas[ataIdx++];
          p.assignedRole = 'atacante';
          tempTeams[t].players.push(p);
        }
      }
    }

    // Etapa 2: Reunir todos os jogadores restantes (sobras de posições + Alas flexíveis)
    const leftoverGols = shufGols.slice(golIdx);
    const leftoverDefs = shufDefs.slice(defIdx);
    const leftoverMeis = shufMeis.slice(meiIdx);
    const leftoverAtas = shufAtas.slice(ataIdx);

    const unallocated = shuffle([
      ...leftoverGols,
      ...leftoverDefs,
      ...leftoverMeis,
      ...leftoverAtas,
      ...shufAlas
    ]);

    // Etapa 3: Preencher as vagas vazias restantes de cada time (serpentina)
    let unallocatedIdx = 0;
    for (let r = 0; r < 7; r++) {
      const isEvenRound = r % 2 === 0;
      const order = isEvenRound 
        ? Array.from({ length: N }, (_, i) => i)
        : Array.from({ length: N }, (_, i) => N - 1 - i);

      for (let t of order) {
        const team = tempTeams[t];
        if (team.players.length < 7 && unallocatedIdx < unallocated.length) {
          const p = unallocated[unallocatedIdx++];
          
          // Encontrar qual cota está vaga neste time para atribuir o papel na UI
          const countGol = team.players.filter(x => x.assignedRole === 'goleiro').length;
          const countDef = team.players.filter(x => x.assignedRole === 'zagueiro').length;
          const countMei = team.players.filter(x => x.assignedRole === 'meia').length;

          if (countGol < 1) p.assignedRole = 'goleiro';
          else if (countDef < 2) p.assignedRole = 'zagueiro';
          else if (countMei < 2) p.assignedRole = 'meia';
          else p.assignedRole = 'atacante';

          team.players.push(p);
        }
      }
    }

    setDraftTeams(tempTeams);
    setDrawMode('balanced');
  };

  // Montar Manualmente
  const handleManualDraw = () => {
    setValidationError(null);
    const N = state.currentTeamCount;

    // Criar times vazios
    const tempTeams = Array.from({ length: N }, (_, idx) => ({
      id: `team-${Date.now()}-${idx}`,
      name: state.customTeamNames[idx] || `Time ${idx + 1}`,
      color: state.teamColors[idx] || (idx === 0 ? '#3b82f6' : idx === 1 ? '#ef4444' : idx === 2 ? '#10b981' : '#f59e0b'),
      players: [] as AssignedPlayer[]
    }));

    setDraftTeams(tempTeams);
    setDrawMode('manual');
    setActiveManualPlayerId(null);
  };

  // Adicionar jogador manual a um time (Posição é preferência, sem bloqueios rígidos)
  const handleAssignToTeam = (teamId: string, player: AssignedPlayer) => {
    const targetTeam = draftTeams.find(t => t.id === teamId);
    if (!targetTeam) return;

    // Validar apenas limite de tamanho (7 jogadores no Fut7)
    if (targetTeam.players.length >= 7) {
      alert(`Este time já atingiu a cota máxima de 7 jogadores.`);
      return;
    }

    const role = getNormalizedRole(player.position);
    
    // Contar quem já está ocupando vagas no time
    const goleiros = targetTeam.players.filter(p => p.assignedRole === 'goleiro').length;
    const defensores = targetTeam.players.filter(p => p.assignedRole === 'zagueiro').length;
    const meias = targetTeam.players.filter(p => p.assignedRole === 'meia').length;
    const atacantes = targetTeam.players.filter(p => p.assignedRole === 'atacante').length;

    // Atribuição de papel flexível baseada na melhor vaga livre
    if (role === 'goleiro' && goleiros < 1) {
      player.assignedRole = 'goleiro';
    } else if (role === 'zagueiro' && defensores < 2) {
      player.assignedRole = 'zagueiro';
    } else if (role === 'meia' && meias < 2) {
      player.assignedRole = 'meia';
    } else if (role === 'atacante' && atacantes < 2) {
      player.assignedRole = 'atacante';
    } else if (role === 'ala') {
      if (meias < 2) player.assignedRole = 'meia';
      else if (atacantes < 2) player.assignedRole = 'atacante';
      else if (defensores < 2) player.assignedRole = 'zagueiro';
      else player.assignedRole = 'atacante';
    } else {
      // Se a posição preferida estiver ocupada, coloca no primeiro setor com vaga livre
      if (goleiros < 1) player.assignedRole = 'goleiro';
      else if (defensores < 2) player.assignedRole = 'zagueiro';
      else if (meias < 2) player.assignedRole = 'meia';
      else player.assignedRole = 'atacante';
    }

    // Mover jogador para o time
    setDraftTeams(prev => prev.map(t => {
      if (t.id === teamId) {
        return { ...t, players: [...t.players, player] };
      }
      return t;
    }));

    setActiveManualPlayerId(null);
  };

  // Remover jogador do time no modo manual
  const handleRemoveFromTeam = (playerId: string) => {
    setDraftTeams(prev => prev.map(t => ({
      ...t,
      players: t.players.filter(p => p.id !== playerId)
    })));
  };

  // Selecionar jogador para troca ou movimentação
  const handlePlayerClickInTeam = (player: AssignedPlayer) => {
    if (drawMode === 'manual') {
      // No modo manual, clicar remove do time e joga de volta pra lista
      handleRemoveFromTeam(player.id);
      return;
    }

    // No modo balanceado, ativa a troca
    if (!swapOriginPlayerId) {
      setSwapOriginPlayerId(player.id);
    } else {
      if (swapOriginPlayerId === player.id) {
        setSwapOriginPlayerId(null);
        return;
      }
      // Executar swap entre times
      const p1 = confirmedPlayers.find(p => p.id === swapOriginPlayerId);
      const p2 = player;
      if (!p1 || !p2) return;

      // Alerta apenas informativo se as posições originais forem diferentes
      const r1 = getNormalizedRole(p1.position);
      const r2 = getNormalizedRole(p2.position);
      if (r1 !== r2) {
        if (!confirm('Atenção: Os jogadores selecionados têm funções diferentes. Isso pode desequilibrar a formação dos times. Deseja prosseguir?')) {
          setSwapOriginPlayerId(null);
          return;
        }
      }

      setDraftTeams(prev => prev.map(t => {
        const hasP1 = t.players.some(p => p.id === p1.id);
        const hasP2 = t.players.some(p => p.id === p2.id);

        if (hasP1) {
          return {
            ...t,
            players: t.players.map(p => p.id === p1.id ? p2 : p)
          };
        }
        if (hasP2) {
          return {
            ...t,
            players: t.players.map(p => p.id === p2.id ? p1 : p)
          };
        }
        return t;
      }));

      setSwapOriginPlayerId(null);
    }
  };

  const toggleTeamCollapse = (teamId: string) => {
    setCollapsedTeams(prev => ({
      ...prev,
      [teamId]: !prev[teamId]
    }));
  };

  const handleClearFormation = () => {
    if (confirm("Deseja limpar a formação atual dos times?\n\nTodos os jogadores voltarão para \"Jogadores sem time\".")) {
      setDraftTeams(prev => prev.map(t => ({ ...t, players: [] })));
      setCollapsedTeams({});
    }
  };

  // Confirmar partida e salvar times
  const handleConfirmTeams = () => {
    // Validar se todos os times estão completos com 7 jogadores
    const isAnyTeamIncomplete = draftTeams.some(t => t.players.length !== 7);
    if (isAnyTeamIncomplete) {
      alert('Todos os times precisam ter exatamente 7 jogadores antes de confirmar a partida.');
      return;
    }

    const legacyTeams = draftTeams.map(t => ({
      id: t.id,
      name: t.name,
      color: t.color,
      players: t.players.map(p => mapToLegacyPlayer(p))
    }));

    const placements: Record<string, number> = {};
    legacyTeams.forEach((team, idx) => {
      placements[team.id] = idx + 1;
    });

    const diaristas = confirmedPlayers.filter(p => p.category?.toLowerCase() === 'diarista');
    const diaristasCount = diaristas.length;
    const diaristasTotalValue = diaristas.reduce((acc, p) => acc + (p.daily_value || state.defaultDiaristaVal || 20), 0);
    const diaristaPayments: Record<string, number> = {};
    diaristas.forEach(p => {
      diaristaPayments[p.id] = p.daily_value || state.defaultDiaristaVal || 20;
    });

    const initialPlayerStats: Record<string, any> = {};
    confirmedPlayers.forEach(p => {
      initialPlayerStats[p.id] = {
        playerId: p.id,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        blueCards: 0,
        redCards: 0
      };
    });

    const hasDevPlayers = confirmedPlayers.some(p => p.id.startsWith('dev-player'));
    if (hasDevPlayers) {
      console.log('Aviso DEV: Partida com jogadores de teste em memória.');
    }

    const newMatchStats: MatchStats = {
      id: `match-${Date.now()}`,
      date: new Date().toISOString(),
      location: 'Arena Ouro Preto',
      format: state.currentFormat,
      status: 'EM ANDAMENTO',
      totalPlayers: confirmedPlayers.length,
      diaristasCount,
      diaristasTotalValue,
      diaristaPayments,
      teams: legacyTeams,
      playerStats: initialPlayerStats,
      placements,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Sincronizar com o banco oficial Supabase
    matchService.saveMatchToSupabase(newMatchStats, organizationId);

    updateState({
      formedTeams: legacyTeams,
      currentActiveMatchStats: newMatchStats
    });

    navigate('/statistics');
  };

  // Auxiliares de exibição para montagem manual
  const unassignedPlayers = confirmedPlayers.filter(
    cp => !draftTeams.some(t => t.players.some(tp => tp.id === cp.id))
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-neon-cyan mb-4"></div>
        <p className="text-sm">Carregando jogadores da organização...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Montar Partida</h1>
        <p className="text-xs text-slate-400">Selecione o formato e monte as equipes.</p>
      </div>

      {step === 'select' ? (
        <>
          {/* FORMATO */}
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

          {/* QUANTIDADE DE TIMES */}
          <div translate="no" className="neon-card rounded-2xl p-4 space-y-4">
            <h2 className="text-sm font-black text-white uppercase tracking-wider">Quantidade de times</h2>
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
                  {count} times
                </button>
              ))}
            </div>
          </div>

          {/* LISTAGEM DE SELEÇÃO */}
          <div className="neon-card rounded-2xl p-4 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-black text-white uppercase tracking-wider">Selecionar Jogadores</h2>
              <span className="text-xs text-neon-cyan font-bold">{selectedRealPlayers.length} selecionados</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {activePositions.map(pos => {
                const count = realPlayers.filter(p => getMappedPosition(p.position, state.currentFormat) === pos).length;
                const isSelected = activePositionFilter === pos;
                return (
                  <button
                    key={pos}
                    onClick={() => setActivePositionFilter(pos)}
                    className={clsx(
                      "p-2 rounded-lg border font-bold text-xs flex justify-between items-center cursor-pointer transition min-w-[100px] flex-1",
                      isSelected ? `border-white/40 bg-white/5 ${posColors[pos]}` : `border-white/10 bg-dark-950 ${posColors[pos]} opacity-60 hover:opacity-100`
                    )}
                  >
                    <span translate="no" className="uppercase tracking-wide">{posNames[pos]}</span>
                    <span className="text-[10px] bg-dark-900 px-2 py-0.5 rounded-full text-white ml-2">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 mt-4 max-h-[350px] overflow-y-auto custom-scrollbar border-t border-white/10 pt-4 pr-1">
              {filteredPlayersByPosition.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-4">Nenhum jogador nesta posição.</p>
              ) : (
                filteredPlayersByPosition.map(p => {
                  const isSelected = state.selectedPlayerIds.includes(p.id);
                  const isDiarista = p.category?.toLowerCase() === 'diarista';
                  const isMensalista = p.category?.toLowerCase() === 'mensalista';
                  const posColor = posColors[p.position?.toLowerCase() || 'goleiro'] || 'text-slate-400';
                  const isDevTest = p.id.startsWith('dev-player');
                  
                  return (
                    <div 
                      key={p.id}
                      onClick={() => togglePlayerSelection(p.id)}
                      className={clsx(
                        "p-2.5 rounded-xl border flex justify-between items-center cursor-pointer text-xs transition relative overflow-hidden",
                        isSelected ? "border-neon-cyan bg-neon-cyan/10" : "border-white/5 bg-dark-950 hover:border-white/20"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <img src={p.photo_url || DEFAULT_PLAYER_PHOTO} alt="Foto" className="w-8 h-8 rounded-full object-cover border border-white/10" />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white">{p.name.split(' ')[0]}</span>
                            {isDevTest && <span className="text-[9px] bg-white/10 text-white/50 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider">Teste</span>}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5 text-[11px]">
                            <span className={clsx("capitalize font-bold", posColor)}>{p.position || 'Sem posição'}</span>
                            <span className="text-slate-500 mx-1">•</span>
                            <span className={isDiarista ? 'text-neon-orange font-bold uppercase' : isMensalista ? 'text-neon-green font-bold uppercase' : 'text-slate-400'}>
                              {p.category || 'Desligado'}
                            </span>
                          </div>
                          {isDiarista && (
                            <span className="text-[12px] text-neon-green font-black block mt-1 tracking-wide">
                              R$ {(p.daily_value || 0).toFixed(2).replace('.', ',')}
                            </span>
                          )}
                        </div>
                      </div>
                      <i className={clsx("fa-solid fa-check-circle text-lg", isSelected ? "text-neon-cyan drop-shadow-[0_0_8px_rgba(0,255,255,0.5)]" : "text-white/10")}></i>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* FINANCEIRO */}
          {selectedDiaristas.length > 0 && (
            <div className="bg-dark-950 border-2 border-neon-green/30 rounded-2xl p-5 shadow-[0_0_20px_rgba(0,255,136,0.1)] mb-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-black text-white uppercase tracking-wider">Diárias da Partida</h2>
                <span className="text-xs text-neon-green font-bold bg-neon-green/10 px-2 py-1 rounded-md">{selectedDiaristas.length} diarista{selectedDiaristas.length > 1 ? 's' : ''}</span>
              </div>

              <div className="space-y-2 mb-4 max-h-32 overflow-y-auto custom-scrollbar pr-2">
                {selectedDiaristas.map(d => (
                  <div key={d.id} className="flex justify-between items-center text-xs">
                    <span className="text-slate-300 font-medium flex items-center gap-2">
                      {d.name.split(' ')[0]}
                      {d.id.startsWith('dev-player') && <span className="text-[9px] bg-white/10 text-white/50 px-1 py-0.5 rounded-sm">TESTE</span>}
                    </span>
                    <span className="text-neon-green font-bold">R$ {(d.daily_value || 0).toFixed(2).replace('.', ',')}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-neon-green/20 flex justify-between items-end">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Total</span>
                <span className="text-2xl font-black text-neon-green drop-shadow-[0_0_8px_rgba(0,255,136,0.5)]">
                  R$ {totalDiaristasValue.toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>
          )}

          <button 
            onClick={handleConfirmPlayers}
            className="w-full bg-blue-600 py-4 rounded-xl text-white font-black uppercase tracking-wider shadow-[0_0_15px_rgba(37,99,235,0.3)] transition hover:bg-blue-500"
          >
            Confirmar Jogadores
          </button>
        </>
      ) : (
        /* ETAPA DE MONTAGEM DE TIMES */
        <div className="space-y-6">
          <div className="bg-dark-900 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-bold text-white uppercase">{state.currentFormat} - {state.currentTeamCount} Times</h3>
              <p className="text-xs text-slate-400">{confirmedPlayers.length} jogadores confirmados</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button 
                onClick={handleClearFormation}
                className="px-3 py-1.5 bg-red-600/10 hover:bg-red-600/20 border border-red-500/20 text-red-400 rounded-lg text-xs font-bold transition flex-1 sm:flex-initial"
              >
                Limpar Formação
              </button>
              <button 
                onClick={() => setStep('select')}
                className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition flex-1 sm:flex-initial"
              >
                Voltar Seleção
              </button>
            </div>
          </div>

          {/* PAINEL INICIAL DE ESCOLHA DO MODO DE CRIAÇÃO */}
          {!drawMode && (
            <div className="neon-card rounded-2xl p-6 text-center space-y-4">
              <h2 className="text-md font-black text-white uppercase tracking-wider">Criar Times</h2>
              <p className="text-xs text-slate-400">Escolha como deseja distribuir os {confirmedPlayers.length} atletas.</p>
              
              {validationError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 text-left">
                  <i className="fa-solid fa-triangle-exclamation mr-2"></i> {validationError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={handleManualDraw}
                  className="p-3 bg-dark-950 border border-white/10 hover:border-white/30 text-white rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  <i className="fa-solid fa-hand-pointer mr-2 text-neon-cyan"></i> Montar Manualmente
                </button>
                <button
                  onClick={handleBalancedDraw}
                  className="p-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  <i className="fa-solid fa-shuffle mr-2"></i> Sorteio Equilibrado
                </button>
              </div>
            </div>
          )}

          {/* SELEÇÃO MANUAL - LISTAGEM DOS SEM TIME (GRID CARDS COMPATÍVEIS) */}
          {drawMode === 'manual' && unassignedPlayers.length > 0 && (
            <div className="neon-card rounded-2xl p-4 space-y-4">
              <h3 className="text-xs font-black text-white uppercase tracking-wider">
                JOGADORES SEM TIME ({unassignedPlayers.length})
              </h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 max-h-[350px] overflow-y-auto custom-scrollbar pr-1">
                {unassignedPlayers.map(p => {
                  const isSelected = activeManualPlayerId === p.id;
                  const isDiarista = p.category?.toLowerCase() === 'diarista';
                  const isMensalista = p.category?.toLowerCase() === 'mensalista';
                  const firstLetter = p.name ? p.name.charAt(0).toUpperCase() : 'J';
                  const posColor = posColors[p.position?.toLowerCase() || 'goleiro'] || 'text-slate-400';

                  return (
                    <div
                      key={p.id}
                      onClick={() => setActiveManualPlayerId(isSelected ? null : p.id)}
                      className={clsx(
                        "p-2 sm:p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2 select-none relative overflow-hidden h-[72px] md:h-[76px]",
                        isSelected ? "border-neon-cyan bg-neon-cyan/20 shadow-[0_0_10px_rgba(0,255,255,0.2)]" : "border-white/5 bg-dark-950 hover:border-white/20"
                      )}
                    >
                      {/* Left Column: Photo + Category Status */}
                      <div className="flex flex-col items-center justify-center flex-shrink-0 w-[42px] sm:w-[48px]">
                        {p.photo_url ? (
                          <img 
                            src={p.photo_url} 
                            alt={p.name} 
                            className="w-9 h-9 rounded-full object-cover border border-white/10" 
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-black text-sm">
                            {firstLetter}
                          </div>
                        )}
                        <span className={clsx(
                          "text-[8px] font-bold uppercase tracking-wider leading-none mt-1 text-center truncate w-full",
                          isMensalista ? "text-neon-green" : isDiarista ? "text-neon-orange" : "text-slate-400"
                        )}>
                          {isMensalista ? 'Mensalista' : isDiarista ? 'Diarista' : 'Off'}
                        </span>
                      </div>

                      {/* Right Column: Name + Position */}
                      <div className="flex flex-col min-w-0 justify-center">
                        <span className="font-extrabold text-white text-[12px] sm:text-[13px] block truncate leading-tight">
                          {p.name.split(' ')[0]}
                        </span>
                        <span className={clsx(
                          "text-[10px] sm:text-[11px] font-medium capitalize mt-0.5 leading-none",
                          posColor
                        )}>
                          {p.position || 'Sem posição'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeManualPlayerId && (
                <div className="p-4 bg-dark-950 border border-neon-cyan/20 rounded-2xl space-y-3 shadow-lg">
                  <p className="text-xs font-bold text-slate-300">
                    Adicionar <span className="text-neon-cyan">{confirmedPlayers.find(p => p.id === activeManualPlayerId)?.name.split(' ')[0]}</span> ao:
                  </p>
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                    {draftTeams.map(t => (
                      <button
                        key={t.id}
                        onClick={() => handleAssignToTeam(t.id, confirmedPlayers.find(p => p.id === activeManualPlayerId)!)}
                        className="px-3 py-2.5 rounded-xl text-xs font-black text-dark-950 transition hover:opacity-90 flex-1 min-w-[80px]"
                        style={{ backgroundColor: t.color }}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EXIBIÇÃO DOS TIMES CRIADOS */}
          {drawMode && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draftTeams.map(t => {
                  const totalInTeam = t.players.length;
                  const isCollapsed = collapsedTeams[t.id] || false;
                  const isComplete = totalInTeam === 7;

                  // Agrupar visualmente por vaga atribuída no time
                  const goleiro = t.players.find(p => p.assignedRole === 'goleiro');
                  const defensores = t.players.filter(p => p.assignedRole === 'zagueiro');
                  const meias = t.players.filter(p => p.assignedRole === 'meia');
                  const atacantes = t.players.filter(p => p.assignedRole === 'atacante');

                  return (
                    <div key={t.id} className="bg-dark-950 border border-white/10 rounded-2xl p-4 space-y-4 transition-all duration-350">
                      {/* Cabeçalho do Time (Área Clicável Inteira) */}
                      <div 
                        onClick={() => toggleTeamCollapse(t.id)}
                        className="flex justify-between items-center pb-2 border-b border-white/5 cursor-pointer select-none group"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.color }}></span>
                          <span className="font-black text-sm text-white uppercase group-hover:text-neon-cyan transition-colors">{t.name}</span>
                          
                          {/* Badge TIME COMPLETO */}
                          {isComplete ? (
                            <span className="text-[9px] font-black text-neon-green bg-neon-green/10 border border-neon-green/20 px-2 py-0.5 rounded uppercase tracking-wider ml-2 animate-pulse">
                              Time Completo
                            </span>
                          ) : (
                            <span className="text-[9px] font-black text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded uppercase tracking-wider ml-2">
                              Incompleto
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-black text-slate-400 bg-white/5 px-2.5 py-1 rounded-md">{totalInTeam}/7</span>
                          <i className={clsx(
                            "fa-solid text-slate-500 text-xs transition-transform duration-200",
                            isCollapsed ? "fa-chevron-right" : "fa-chevron-down"
                          )}></i>
                        </div>
                      </div>

                      {/* Exibir conteúdo apenas se NÃO estiver encolhido */}
                      {!isCollapsed && (
                        <div className="space-y-4 animate-fadeIn">
                          {/* Quadro de composição informativa */}
                          <div className="grid grid-cols-4 gap-1 text-center bg-white/5 py-1.5 rounded-lg text-[9px] font-bold text-slate-400">
                            <div>GOL: {goleiro ? 1 : 0}/1</div>
                            <div>DEF: {defensores.length}/2</div>
                            <div>MEI: {meias.length}/2</div>
                            <div>ATA: {atacantes.length}/2</div>
                          </div>

                          {/* Lista de Jogadores organizados por setor */}
                          <div className="space-y-3">
                            {/* Goleiro */}
                            <div>
                              <div className="text-[9px] font-black text-amber-400 uppercase tracking-wider mb-1">Goleiro</div>
                              {goleiro ? (
                                <div 
                                  onClick={(e) => { e.stopPropagation(); handlePlayerClickInTeam(goleiro); }}
                                  className={clsx(
                                    "p-2 rounded-xl bg-dark-900 border text-xs font-medium flex justify-between items-center cursor-pointer hover:border-white/20 transition",
                                    swapOriginPlayerId === goleiro.id ? "border-neon-cyan shadow-[0_0_10px_rgba(0,255,255,0.2)]" : "border-white/5 text-white"
                                  )}
                                >
                                  <span>{goleiro.name}</span>
                                  <span className={clsx("text-[10px] font-bold uppercase", posColors[goleiro.position?.toLowerCase() || 'goleiro'])}>
                                    {goleiro.position}
                                  </span>
                                </div>
                              ) : (
                                <div className="p-2 text-xs text-slate-600 border border-dashed border-white/5 rounded-xl text-center">Vago</div>
                              )}
                            </div>

                            {/* Defesa */}
                            <div>
                              <div className="text-[9px] font-black text-red-400 uppercase tracking-wider mb-1">Defesa</div>
                              <div className="space-y-1">
                                {defensores.map(p => (
                                  <div 
                                    key={p.id}
                                    onClick={(e) => { e.stopPropagation(); handlePlayerClickInTeam(p); }}
                                    className={clsx(
                                      "p-2 rounded-xl bg-dark-900 border text-xs font-medium flex justify-between items-center cursor-pointer hover:border-white/20 transition",
                                      swapOriginPlayerId === p.id ? "border-neon-cyan shadow-[0_0_10px_rgba(0,255,255,0.2)]" : "border-white/5 text-white"
                                    )}
                                  >
                                    <span>{p.name}</span>
                                    <span className={clsx("text-[10px] font-bold uppercase", posColors[p.position?.toLowerCase() || 'zagueiro'])}>
                                      {p.position}
                                    </span>
                                  </div>
                                ))}
                                {defensores.length < 2 && Array.from({ length: 2 - defensores.length }).map((_, i) => (
                                  <div key={i} className="p-2 text-xs text-slate-600 border border-dashed border-white/5 rounded-xl text-center">Vago</div>
                                ))}
                              </div>
                            </div>

                            {/* Meias */}
                            <div>
                              <div className="text-[9px] font-black text-purple-400 uppercase tracking-wider mb-1">Meio</div>
                              <div className="space-y-1">
                                {meias.map(p => (
                                  <div 
                                    key={p.id}
                                    onClick={(e) => { e.stopPropagation(); handlePlayerClickInTeam(p); }}
                                    className={clsx(
                                      "p-2 rounded-xl bg-dark-900 border text-xs font-medium flex justify-between items-center cursor-pointer hover:border-white/20 transition",
                                      swapOriginPlayerId === p.id ? "border-neon-cyan shadow-[0_0_10px_rgba(0,255,255,0.2)]" : "border-white/5 text-white"
                                    )}
                                  >
                                    <span>{p.name}</span>
                                    <span className={clsx("text-[10px] font-bold uppercase", posColors[p.position?.toLowerCase() || 'meia'])}>
                                      {p.position}
                                    </span>
                                  </div>
                                ))}
                                {meias.length < 2 && Array.from({ length: 2 - meias.length }).map((_, i) => (
                                  <div key={i} className="p-2 text-xs text-slate-600 border border-dashed border-white/5 rounded-xl text-center">Vago</div>
                                ))}
                              </div>
                            </div>

                            {/* Atacantes */}
                            <div>
                              <div className="text-[9px] font-black text-blue-400 uppercase tracking-wider mb-1">Ataque</div>
                              <div className="space-y-1">
                                {atacantes.map(p => (
                                  <div 
                                    key={p.id}
                                    onClick={(e) => { e.stopPropagation(); handlePlayerClickInTeam(p); }}
                                    className={clsx(
                                      "p-2 rounded-xl bg-dark-900 border text-xs font-medium flex justify-between items-center cursor-pointer hover:border-white/20 transition",
                                      swapOriginPlayerId === p.id ? "border-neon-cyan shadow-[0_0_10px_rgba(0,255,255,0.2)]" : "border-white/5 text-white"
                                    )}
                                  >
                                    <span>{p.name}</span>
                                    <span className={clsx("text-[10px] font-bold uppercase", posColors[p.position?.toLowerCase() || 'atacante'])}>
                                      {p.position}
                                    </span>
                                  </div>
                                ))}
                                {atacantes.length < 2 && Array.from({ length: 2 - atacantes.length }).map((_, i) => (
                                  <div key={i} className="p-2 text-xs text-slate-600 border border-dashed border-white/5 rounded-xl text-center">Vago</div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* CONTROLES DE AÇÃO PÓS-MONTAGEM */}
              <div className="space-y-3 pt-4">
                {drawMode === 'balanced' && (
                  <button
                    onClick={handleBalancedDraw}
                    className="w-full bg-dark-900 border border-white/10 hover:border-white/20 py-3.5 rounded-xl text-white font-bold text-xs transition cursor-pointer"
                  >
                    <i className="fa-solid fa-arrows-rotate mr-2"></i> Sortear Novamente
                  </button>
                )}

                {swapOriginPlayerId && (
                  <div className="p-3 bg-neon-cyan/10 border border-neon-cyan/30 rounded-xl text-center text-xs text-neon-cyan animate-pulse">
                    Clique em outro jogador de qualquer time para efetuar a troca manual estruturada.
                  </div>
                )}

                <button
                  onClick={handleConfirmTeams}
                  className="w-full bg-neon-green py-4 rounded-xl text-slate-950 font-black uppercase tracking-wider neon-btn-green transition hover:bg-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)] cursor-pointer"
                >
                  <i className="fa-solid fa-circle-check mr-2"></i> Confirmar Times
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Matches;
