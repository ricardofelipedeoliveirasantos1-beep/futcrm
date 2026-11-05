import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { playerService } from '../services/playerService';
import { matchService } from '../services/matchService';
import type { MatchFormat, LegacyPlayer, Player, MatchStats } from '../types';
import { getPositionLabel, isGoalkeeper } from '../utils/positionColors';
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
  const posNames: Record<string, string> = { 
    goleiro: 'GOLEIRO', 
    fixo: 'FIXO (ZAGA)',
    'fixo (zaga)': 'FIXO (ZAGA)',
    zagueiro: 'ZAGUEIRO', 
    lateral: 'LATERAL', 
    volante: 'VOLANTE', 
    meia: 'MEIA', 
    atacante: 'ATACANTE', 
    ala: 'ALA', 
    pivo: 'PIVÔ',
    'pivô': 'PIVÔ',
  };

  const posColors: Record<string, string> = {
    goleiro: 'text-amber-400',
    fixo: 'text-red-500',
    'fixo (zaga)': 'text-red-500',
    zagueiro: 'text-red-500',
    lateral: 'text-orange-500',
    volante: 'text-purple-500',
    meia: 'text-fuchsia-400',
    ala: 'text-sky-400',
    atacante: 'text-blue-500',
    pivo: 'text-pink-400',
    'pivô': 'text-pink-400',
  };

  const activeFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || state.currentFormat || 'Fut7';

  // Sincroniza automaticamente a modalidade ativa das configurações
  useEffect(() => {
    const updates: Partial<typeof state> = {};
    if (state.currentFormat !== activeFormat) {
      updates.currentFormat = activeFormat;
    }
    if (activeFormat === 'Fut11' && state.currentTeamCount > 2) {
      updates.currentTeamCount = 2;
    }
    if (Object.keys(updates).length > 0) {
      updateState(updates);
    }
  }, [activeFormat, state.currentFormat, state.currentTeamCount, updateState]);

  useEffect(() => {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    const fetchPlayers = async () => {
      try {
        setLoading(true);
        const data = await playerService.getPlayers(organizationId, activeFormat);
        setRealPlayers(data);
      } catch (err) {
        console.error('Erro ao carregar jogadores na partida', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlayers();
  }, [organizationId, activeFormat]);

  const getActivePositions = (fmt: MatchFormat): string[] => {
    if (fmt === 'Fut5') return ['goleiro', 'fixo', 'ala', 'pivo'];
    if (fmt === 'Fut7') return ['goleiro', 'zagueiro', 'meia', 'atacante'];
    // Fut11: exatamente 6 posições oficiais
    return ['goleiro', 'zagueiro', 'lateral', 'volante', 'meia', 'atacante'];
  };

  const getMappedPosition = (playerPos: string | null, fmt: MatchFormat): string => {
    const p = (playerPos || 'goleiro').toLowerCase().trim();
    if (fmt === 'Fut5') {
      if (p === 'goleiro') return 'goleiro';
      if (p === 'fixo' || p === 'fixo (zaga)' || p === 'zaga' || p === 'zagueiro') return 'fixo';
      if (p === 'ala' || p === 'lateral' || p === 'volante' || p === 'meia') return 'ala';
      if (p === 'pivo' || p === 'pivô' || p === 'atacante') return 'pivo';
      return 'ala';
    }
    if (fmt === 'Fut7') {
      if (p === 'goleiro') return 'goleiro';
      if (p === 'zagueiro' || p === 'fixo' || p === 'fixo (zaga)' || p === 'zaga' || p === 'lateral') return 'zagueiro';
      if (p === 'meia' || p === 'volante' || p === 'ala') return 'meia';
      if (p === 'atacante' || p === 'pivo' || p === 'pivô') return 'atacante';
      return 'meia';
    }
    // Fut11 (6 posições oficiais: goleiro, zagueiro, lateral, volante, meia, atacante)
    if (p === 'goleiro') return 'goleiro';
    if (p === 'zagueiro' || p === 'fixo' || p === 'fixo (zaga)' || p === 'zaga') return 'zagueiro';
    if (p === 'lateral') return 'lateral';
    if (p === 'volante') return 'volante';
    if (p === 'meia' || p === 'ala') return 'meia';
    if (p === 'atacante' || p === 'pivo' || p === 'pivô') return 'atacante';
    return 'meia';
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
  const defaultDiaristaFee = state.defaultDiaristaVal || 20;
  const selectedDiaristas = selectedRealPlayers.filter(p => (p.category || '').toLowerCase().trim() === 'diarista' && !isGoalkeeper(p.position));
  const totalDiaristasValue = selectedDiaristas.reduce((acc, p) => acc + (p.daily_value || defaultDiaristaFee), 0);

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
  const getNormalizedRole = (pos: string | null, fmt: MatchFormat = state.currentFormat): 'goleiro' | 'zagueiro' | 'meia' | 'atacante' => {
    const p = (pos || 'goleiro').toLowerCase().trim();
    if (p === 'goleiro') return 'goleiro';

    if (fmt === 'Fut5') {
      if (p === 'fixo' || p === 'fixo (zaga)' || p === 'zaga' || p === 'zagueiro') return 'zagueiro'; // Setor Fixo (Zaga)
      if (p === 'ala' || p === 'lateral' || p === 'volante' || p === 'meia') return 'meia'; // Setor Alas
      if (p === 'pivo' || p === 'pivô' || p === 'atacante') return 'atacante'; // Setor Pivô
      return 'meia';
    }

    if (fmt === 'Fut7') {
      if (p === 'zagueiro' || p === 'fixo' || p === 'fixo (zaga)' || p === 'zaga' || p === 'lateral') return 'zagueiro';
      if (p === 'meia' || p === 'volante' || p === 'ala') return 'meia';
      if (p === 'atacante' || p === 'pivo' || p === 'pivô') return 'atacante';
      return 'meia';
    }

    // Fut11
    if (p === 'zagueiro' || p === 'lateral' || p === 'fixo' || p === 'fixo (zaga)' || p === 'zaga') return 'zagueiro';
    if (p === 'meia' || p === 'volante' || p === 'ala') return 'meia';
    if (p === 'atacante' || p === 'pivo' || p === 'pivô') return 'atacante';
    return 'meia';
  };

  const getTeamColor = (teamName: string, defaultColor: string) => {
    const n = teamName.toUpperCase();
    if (n.includes('AZUL')) return '#00ffff'; // neon-cyan
    if (n.includes('AMARELO')) return '#facc15'; // yellow
    if (n.includes('VERDE')) return '#39ff14'; // neon-green
    if (n.includes('VERMELHO')) return '#ef4444'; // red
    return defaultColor;
  };

  // Sorteio Equilibrado por Posição (Serpentina) - Flexibilizado (Posição é preferência)
  const handleBalancedDraw = () => {
    setValidationError(null);
    const N = state.currentTeamCount;

    // Apenas validar se há jogadores suficientes para formar pelo menos 1 jogador por time
    if (confirmedPlayers.length < N) {
      setValidationError(`Não há jogadores suficientes para formar os ${N} times.`);
      return;
    }

    const maxCapacity = state.currentFormat === 'Fut11' ? 11 : state.currentFormat === 'Fut5' ? 5 : 7;
    const baseQuota = Math.floor(confirmedPlayers.length / N);
    const remainder = confirmedPlayers.length % N;

    // Preparar os times vazios com suas cotas ideais
    const tempTeams = Array.from({ length: N }, (_, idx) => {
      const name = state.customTeamNames[idx] || `Time ${idx + 1}`;
      const defaultColor = state.teamColors[idx] || (idx === 0 ? '#3b82f6' : idx === 1 ? '#ef4444' : idx === 2 ? '#10b981' : '#f59e0b');
      const color = getTeamColor(name, defaultColor);

      return {
        id: `team-${Date.now()}-${idx}`,
        name,
        color,
        capacity: Math.min(baseQuota + (idx < remainder ? 1 : 0), maxCapacity),
        players: [] as AssignedPlayer[]
      };
    });

    const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);

    // Piscinas por afinidade de acordo com a modalidade
    let poolGol: AssignedPlayer[] = [];
    let poolDef: AssignedPlayer[] = [];
    let poolMei: AssignedPlayer[] = [];
    let poolAta: AssignedPlayer[] = [];

    const isFut5 = state.currentFormat === 'Fut5';
    const isFut7 = state.currentFormat === 'Fut7';

    if (isFut5) {
      // FUT5: Goleiro (1), Fixo (Zaga) (1), Ala (2), Pivô (1)
      const pGol = shuffle(confirmedPlayers.filter(p => (p.position || '').toLowerCase().trim() === 'goleiro'));
      const pFixo = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'fixo' || pos === 'fixo (zaga)' || pos === 'zaga' || pos === 'zagueiro';
      }));
      const pAla = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'ala' || pos === 'lateral' || pos === 'volante' || pos === 'meia';
      }));
      const pPivo = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'pivo' || pos === 'pivô' || pos === 'atacante';
      }));

      poolGol = pGol;
      poolDef = [...pFixo, ...pAla, ...pPivo];
      poolMei = [...pAla, ...pFixo, ...pPivo];
      poolAta = [...pPivo, ...pAla, ...pFixo];
    } else if (isFut7) {
      // FUT7: Goleiro (1), Zagueiro (2), Meia (2), Atacante (2)
      const pGol = shuffle(confirmedPlayers.filter(p => (p.position || '').toLowerCase().trim() === 'goleiro'));
      const pZag = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'zagueiro' || pos === 'fixo' || pos === 'fixo (zaga)' || pos === 'zaga' || pos === 'lateral';
      }));
      const pMei = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'meia' || pos === 'volante' || pos === 'ala';
      }));
      const pAta = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'atacante' || pos === 'pivo' || pos === 'pivô';
      }));

      poolGol = pGol;
      poolDef = [...pZag, ...pMei, ...pAta];
      poolMei = [...pMei, ...pZag, ...pAta];
      poolAta = [...pAta, ...pMei, ...pZag];
    } else {
      // FUT11: 6 posições oficiais: Goleiro (1), Defesa [Zagueiro+Lateral] (4), Meio [Volante+Meia] (4), Ataque [Atacante] (2) -> 11
      const pGol = shuffle(confirmedPlayers.filter(p => (p.position || '').toLowerCase().trim() === 'goleiro'));
      const pZag = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'zagueiro' || pos === 'fixo' || pos === 'fixo (zaga)' || pos === 'zaga';
      }));
      const pLat = shuffle(confirmedPlayers.filter(p => (p.position || '').toLowerCase().trim() === 'lateral'));
      const pVol = shuffle(confirmedPlayers.filter(p => (p.position || '').toLowerCase().trim() === 'volante'));
      const pMei = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'meia' || pos === 'ala';
      }));
      const pAta = shuffle(confirmedPlayers.filter(p => {
        const pos = (p.position || '').toLowerCase().trim();
        return pos === 'atacante' || pos === 'pivo' || pos === 'pivô';
      }));

      poolGol = pGol;
      poolDef = [...pZag, ...pLat, ...pVol, ...pMei, ...pAta];
      poolMei = [...pVol, ...pMei, ...pLat, ...pZag, ...pAta];
      poolAta = [...pAta, ...pMei, ...pVol, ...pLat, ...pZag];
    }

    const usedIds = new Set<string>();

    const assignPlayer = (teamIndex: number, role: 'goleiro' | 'zagueiro' | 'meia' | 'atacante', pool: AssignedPlayer[]) => {
      const team = tempTeams[teamIndex];
      if (team.players.length >= team.capacity) return false;
      
      for (const p of pool) {
        if (!usedIds.has(p.id)) {
          usedIds.add(p.id);
          p.assignedRole = role;
          team.players.push(p);
          return true;
        }
      }
      return false;
    };

    // 1. Goleiros (1 por time)
    for (let t = 0; t < N; t++) {
      assignPlayer(t, 'goleiro', poolGol);
    }

    // 2. Defesa (FUT5: 1 Fixo (Zaga) | FUT7: 2 Zagueiros | FUT11: 4 Defensores)
    const defSlots = state.currentFormat === 'Fut5' ? 1 : (state.currentFormat === 'Fut11' ? 4 : 2);
    for (let s = 0; s < defSlots; s++) {
      const order = s % 2 === 0 ? Array.from({ length: N }, (_, i) => i) : Array.from({ length: N }, (_, i) => N - 1 - i);
      for (let t of order) assignPlayer(t, 'zagueiro', poolDef);
    }

    // 3. Meias / Alas (FUT5: 2 Alas | FUT7: 2 Meias | FUT11: 4 Meias)
    const meiSlots = state.currentFormat === 'Fut5' ? 2 : (state.currentFormat === 'Fut11' ? 4 : 2);
    for (let s = 0; s < meiSlots; s++) {
      const order = s % 2 === 0 ? Array.from({ length: N }, (_, i) => i) : Array.from({ length: N }, (_, i) => N - 1 - i);
      for (let t of order) assignPlayer(t, 'meia', poolMei);
    }

    // 4. Ataque / Pivô (FUT5: 1 Pivô | FUT7: 2 Atacantes | FUT11: 2 Atacantes)
    const ataSlots = state.currentFormat === 'Fut5' ? 1 : (state.currentFormat === 'Fut11' ? 2 : 2);
    for (let s = 0; s < ataSlots; s++) {
      const order = s % 2 === 0 ? Array.from({ length: N }, (_, i) => i) : Array.from({ length: N }, (_, i) => N - 1 - i);
      for (let t of order) assignPlayer(t, 'atacante', poolAta);
    }

    // 5. Sobras (Preenche até a cota)
    const unallocated = shuffle(confirmedPlayers.filter(p => !usedIds.has(p.id)));
    for (const p of unallocated) {
      // Priorizar times com menos jogadores para balancear
      const availableTeams = tempTeams.filter(t => t.players.length < t.capacity).sort((a, b) => a.players.length - b.players.length);
      if (availableTeams.length > 0) {
        const team = availableTeams[0];
        
        const countGol = team.players.filter(x => x.assignedRole === 'goleiro').length;
        const countDef = team.players.filter(x => x.assignedRole === 'zagueiro').length;
        const countMei = team.players.filter(x => x.assignedRole === 'meia').length;

        if (countGol < 1) p.assignedRole = 'goleiro';
        else if (countDef < defSlots) p.assignedRole = 'zagueiro';
        else if (countMei < meiSlots) p.assignedRole = 'meia';
        else p.assignedRole = 'atacante';

        team.players.push(p);
        usedIds.add(p.id);
      }
    }

    // Remover propriedade extra `capacity` que não existia no estado anterior
    setDraftTeams(tempTeams.map(({ id, name, color, players }) => ({ id, name, color, players })));
    setDrawMode('balanced');
  };

  // Montar Manualmente
  const handleManualDraw = () => {
    setValidationError(null);
    const N = state.currentTeamCount;

    // Validar se há jogadores suficientes para formar pelo menos 1 jogador por time
    if (confirmedPlayers.length < N) {
      setValidationError(`Não há jogadores suficientes para formar os ${N} times.`);
      return;
    }

    // Criar times vazios
    const tempTeams = Array.from({ length: N }, (_, idx) => {
      const name = state.customTeamNames[idx] || `Time ${idx + 1}`;
      const defaultColor = state.teamColors[idx] || (idx === 0 ? '#3b82f6' : idx === 1 ? '#ef4444' : idx === 2 ? '#10b981' : '#f59e0b');
      const color = getTeamColor(name, defaultColor);

      return {
        id: `team-${Date.now()}-${idx}`,
        name,
        color,
        players: [] as AssignedPlayer[]
      };
    });

    setDraftTeams(tempTeams);
    setDrawMode('manual');
    setActiveManualPlayerId(null);
  };

  // Adicionar jogador manual a um time (Posição é preferência, sem bloqueios rígidos)
  const handleAssignToTeam = (teamId: string, player: AssignedPlayer) => {
    const targetTeam = draftTeams.find(t => t.id === teamId);
    if (!targetTeam) return;

    const maxCapacity = state.currentFormat === 'Fut11' ? 11 : state.currentFormat === 'Fut5' ? 5 : 7;
    // Validar apenas limite de tamanho da modalidade
    if (targetTeam.players.length >= maxCapacity) {
      alert(`Este time já atingiu a cota máxima de ${maxCapacity} jogadores.`);
      return;
    }

    const defSlots = state.currentFormat === 'Fut5' ? 1 : (state.currentFormat === 'Fut11' ? 4 : 2);
    const meiSlots = state.currentFormat === 'Fut5' ? 2 : (state.currentFormat === 'Fut11' ? 4 : 2);
    const ataSlots = state.currentFormat === 'Fut5' ? 1 : (state.currentFormat === 'Fut11' ? 2 : 2);

    const role = getNormalizedRole(player.position, state.currentFormat);
    
    // Contar quem já está ocupando vagas no time
    const goleiros = targetTeam.players.filter(p => p.assignedRole === 'goleiro').length;
    const defensores = targetTeam.players.filter(p => p.assignedRole === 'zagueiro').length;
    const meias = targetTeam.players.filter(p => p.assignedRole === 'meia').length;
    const atacantes = targetTeam.players.filter(p => p.assignedRole === 'atacante').length;

    // Atribuição de papel flexível baseada na melhor vaga livre
    if (role === 'goleiro' && goleiros < 1) {
      player.assignedRole = 'goleiro';
    } else if (role === 'zagueiro' && defensores < defSlots) {
      player.assignedRole = 'zagueiro';
    } else if (role === 'meia' && meias < meiSlots) {
      player.assignedRole = 'meia';
    } else if (role === 'atacante' && atacantes < ataSlots) {
      player.assignedRole = 'atacante';
    } else {
      // Se a posição preferida estiver ocupada, coloca no primeiro setor com vaga livre
      if (goleiros < 1) player.assignedRole = 'goleiro';
      else if (defensores < defSlots) player.assignedRole = 'zagueiro';
      else if (meias < meiSlots) player.assignedRole = 'meia';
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
      const r1 = getNormalizedRole(p1.position, state.currentFormat);
      const r2 = getNormalizedRole(p2.position, state.currentFormat);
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
    // Validar se os times têm ao menos 1 jogador
    const isAnyTeamEmpty = draftTeams.some(t => t.players.length === 0);
    if (isAnyTeamEmpty) {
      alert('Todos os times precisam ter pelo menos 1 jogador para iniciar a partida.');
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

    const newMatchStats: MatchStats = {
      id: `match-${Date.now()}`,
      date: new Date().toISOString(),
      location: 'Arena Ouro Preto',
      format: state.currentFormat,
      status: 'in_progress',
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
      {/* CABEÇALHO REORGANIZADO: MONTAR PARTIDA À ESQUERDA / MODALIDADE À DIREITA */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-white uppercase tracking-wider">Montar Partida</h1>
          <p className="text-xs text-slate-400">Monte as equipes para a partida atual.</p>
        </div>
        <div className="flex flex-col items-end gap-1 select-none">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Modalidade</span>
          <div className="px-3.5 py-1.5 rounded-xl bg-dark-950 border border-neon-cyan/50 shadow-[0_0_12px_rgba(0,240,255,0.18)] flex items-center gap-1.5">
            <span className="text-xs">⚽</span>
            <span className="text-xs font-black text-neon-cyan tracking-wider uppercase">
              {activeFormat.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {step === 'select' ? (
        <>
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

            {/* GRADE DE POSIÇÕES DINÂMICA: FUT5 (2x2), FUT7 (2x2), FUT11 (3x2) */}
            <div className={clsx(
              "grid gap-2 sm:gap-2.5",
              state.currentFormat === 'Fut11' ? "grid-cols-3" : "grid-cols-2"
            )}>
              {activePositions.map(pos => {
                const count = realPlayers.filter(p => getMappedPosition(p.position, state.currentFormat) === pos).length;
                const isSelected = activePositionFilter === pos;
                return (
                  <button
                    key={pos}
                    onClick={() => setActivePositionFilter(pos)}
                    className={clsx(
                      "p-2.5 sm:p-3 rounded-xl border flex items-center justify-between cursor-pointer transition select-none min-h-[44px]",
                      isSelected 
                        ? `border-white/40 bg-white/10 shadow-[0_0_12px_rgba(255,255,255,0.08)] ${posColors[pos]}` 
                        : `border-white/5 bg-dark-950/80 ${posColors[pos]} opacity-60 hover:opacity-100 hover:border-white/20`
                    )}
                  >
                    <span translate="no" className="font-extrabold text-[10px] sm:text-xs uppercase tracking-wider truncate mr-1">
                      {posNames[pos]}
                    </span>
                    <span className={clsx(
                      "text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded-full shrink-0 transition-colors",
                      isSelected ? "bg-white/15 text-white" : "bg-dark-900 text-slate-300"
                    )}>
                      {count}
                    </span>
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
                  const isGoleiro = isGoalkeeper(p.position);
                  const isDiarista = !isGoleiro && p.category?.toLowerCase() === 'diarista';
                  const isMensalista = !isGoleiro && p.category?.toLowerCase() === 'mensalista';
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
                            <span className={clsx("capitalize font-bold", posColor)}>{getPositionLabel(p.position)}</span>
                            <span className="text-slate-500 mx-1">•</span>
                            <span className={isGoleiro ? 'text-amber-400 font-bold uppercase' : isDiarista ? 'text-neon-orange font-bold uppercase' : isMensalista ? 'text-neon-green font-bold uppercase' : 'text-slate-400'}>
                              {isGoleiro ? 'OFF / ISENTO' : (p.category || 'Desligado')}
                            </span>
                          </div>
                          {isGoleiro ? (
                            <span className="text-[11px] text-amber-400/90 font-black block mt-0.5 tracking-wider uppercase">
                              ISENTO (GOLEIRO)
                            </span>
                          ) : isDiarista ? (
                            <span className="text-[12px] text-neon-green font-black block mt-1 tracking-wide">
                              R$ {((p.daily_value && p.daily_value > 0) ? p.daily_value : defaultDiaristaFee).toFixed(2).replace('.', ',')}
                            </span>
                          ) : null}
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
                    <span className="text-neon-green font-bold">R$ {((d.daily_value && d.daily_value > 0) ? d.daily_value : defaultDiaristaFee).toFixed(2).replace('.', ',')}</span>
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
                          {getPositionLabel(p.position)}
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
                  const maxCapacity = state.currentFormat === 'Fut11' ? 11 : state.currentFormat === 'Fut5' ? 5 : 7;
                  const isComplete = totalInTeam >= maxCapacity;

                  const defSlots = state.currentFormat === 'Fut5' ? 1 : (state.currentFormat === 'Fut11' ? 4 : 2);
                  const meiSlots = state.currentFormat === 'Fut5' ? 2 : (state.currentFormat === 'Fut11' ? 4 : 2);
                  const ataSlots = state.currentFormat === 'Fut5' ? 1 : (state.currentFormat === 'Fut11' ? 2 : 2);

                  const defLabel = state.currentFormat === 'Fut5' ? 'Fixo (Zaga)' : (state.currentFormat === 'Fut7' ? 'Zagueiros' : 'Defesa');
                  const meiLabel = state.currentFormat === 'Fut5' ? 'Alas' : (state.currentFormat === 'Fut7' ? 'Meias' : 'Meio');
                  const ataLabel = state.currentFormat === 'Fut5' ? 'Pivô' : (state.currentFormat === 'Fut7' ? 'Atacantes' : 'Ataque');

                  const defShort = state.currentFormat === 'Fut5' ? 'FIX' : (state.currentFormat === 'Fut7' ? 'ZAG' : 'DEF');
                  const meiShort = state.currentFormat === 'Fut5' ? 'ALA' : 'MEI';
                  const ataShort = state.currentFormat === 'Fut5' ? 'PIV' : 'ATA';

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
                        className="flex items-center justify-between pb-2 border-b border-white/5 cursor-pointer select-none group"
                      >
                        {/* Esquerda: Cor + Nome */}
                        <div className="flex items-center gap-2 flex-1 min-w-0 pr-2">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }}></span>
                          <span className="font-black text-sm text-white uppercase truncate group-hover:text-neon-cyan transition-colors">{t.name}</span>
                        </div>
                        
                        {/* Direita: Status + Contador + Ícone */}
                        <div className="flex items-center gap-2 shrink-0">
                          {isComplete ? (
                            <span className="text-[9px] font-black text-neon-green bg-neon-green/10 border border-neon-green/20 px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse whitespace-nowrap">
                              Time Completo
                            </span>
                          ) : (
                            <span className="text-[9px] font-black text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded uppercase tracking-wider whitespace-nowrap">
                              {maxCapacity - totalInTeam === 1 ? 'Falta 1' : `Faltam ${maxCapacity - totalInTeam}`}
                            </span>
                          )}
                          <span className="text-xs font-black text-slate-400 bg-white/5 px-2 py-1 rounded-md w-11 text-center">{totalInTeam}/{maxCapacity}</span>
                          <i className={clsx(
                            "fa-solid text-slate-500 text-xs transition-transform duration-200 w-3 text-center",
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
                            <div>{defShort}: {defensores.length}/{defSlots}</div>
                            <div>{meiShort}: {meias.length}/{meiSlots}</div>
                            <div>{ataShort}: {atacantes.length}/{ataSlots}</div>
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
                                  <span className={clsx("text-[10px] font-bold uppercase", posColors[(goleiro.position || 'goleiro').toLowerCase().trim()] || 'text-amber-400')}>
                                    {getPositionLabel(goleiro.position)}
                                  </span>
                                </div>
                              ) : (
                                <div className="p-2 text-xs text-slate-600 border border-dashed border-white/5 rounded-xl text-center">Vago</div>
                              )}
                            </div>

                            {/* Defesa / Fixo (Zaga) */}
                            <div>
                              <div className="text-[9px] font-black text-red-400 uppercase tracking-wider mb-1">{defLabel}</div>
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
                                    <span className={clsx("text-[10px] font-bold uppercase", posColors[(p.position || 'zagueiro').toLowerCase().trim()] || 'text-red-500')}>
                                      {getPositionLabel(p.position)}
                                    </span>
                                  </div>
                                ))}
                                {defensores.length < defSlots && Array.from({ length: defSlots - defensores.length }).map((_, i) => (
                                  <div key={i} className="p-2 text-xs text-slate-600 border border-dashed border-white/5 rounded-xl text-center">Vago</div>
                                ))}
                              </div>
                            </div>

                            {/* Meias / Alas */}
                            <div>
                              <div className="text-[9px] font-black text-purple-400 uppercase tracking-wider mb-1">{meiLabel}</div>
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
                                    <span className={clsx("text-[10px] font-bold uppercase", posColors[(p.position || 'meia').toLowerCase().trim()] || 'text-fuchsia-400')}>
                                      {getPositionLabel(p.position)}
                                    </span>
                                  </div>
                                ))}
                                {meias.length < meiSlots && Array.from({ length: meiSlots - meias.length }).map((_, i) => (
                                  <div key={i} className="p-2 text-xs text-slate-600 border border-dashed border-white/5 rounded-xl text-center">Vago</div>
                                ))}
                              </div>
                            </div>

                            {/* Atacantes / Pivô */}
                            <div>
                              <div className="text-[9px] font-black text-blue-400 uppercase tracking-wider mb-1">{ataLabel}</div>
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
                                    <span className={clsx("text-[10px] font-bold uppercase", posColors[(p.position || 'atacante').toLowerCase().trim()] || 'text-blue-500')}>
                                      {getPositionLabel(p.position)}
                                    </span>
                                  </div>
                                ))}
                                {atacantes.length < ataSlots && Array.from({ length: ataSlots - atacantes.length }).map((_, i) => (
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
