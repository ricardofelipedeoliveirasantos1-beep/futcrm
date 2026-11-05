import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { matchService } from '../services/matchService';
import type { MatchFormat } from '../types';
import { 
  Trophy, 
  Crown, 
  ChevronDown, 
  ChevronUp, 
  Flame, 
  Award, 
  ShieldAlert, 
  Target, 
  Zap, 
  Calendar,
  Lock
} from 'lucide-react';
import clsx from 'clsx';
import PremiumFeatureModal from '../components/PremiumFeatureModal';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

type RankingCategory = 'geral' | 'pontos' | 'artilheiro' | 'assistente' | 'campeao' | 'ralabosta' | 'cartoes';

interface PlayerRankingStats {
  id: string;
  name: string;
  photo?: string;
  category: string;
  matches: number;     // JG
  goals: number;       // GO
  assists: number;     // AS
  champion: number;    // CP (1º Lugar)
  vice: number;        // VC (2º Lugar)
  ralabosta: number;   // RB (Último Lugar)
  yellowCards: number; // AM
  blueCards: number;   // AZ
  redCards: number;    // VM
  totalCards: number;  // Total de cartões
  points: number;      // PT: (CP * 3) + GO + AS + VC
}

const CATEGORIES: { id: RankingCategory; label: string; icon: any; shortLabel: string }[] = [
  { id: 'geral', label: 'Ranking Geral', icon: Trophy, shortLabel: 'Geral' },
  { id: 'pontos', label: 'Ranking Pontos', icon: Zap, shortLabel: 'Pontos' },
  { id: 'artilheiro', label: 'Artilheiro', icon: Flame, shortLabel: 'Gols' },
  { id: 'assistente', label: 'Assistente', icon: Target, shortLabel: 'Assists' },
  { id: 'campeao', label: 'Mais Campeão', icon: Crown, shortLabel: 'Títulos' },
  { id: 'ralabosta', label: 'Ralabosta', icon: ShieldAlert, shortLabel: 'Ralabosta' },
  { id: 'cartoes', label: 'Mais Cartão', icon: Award, shortLabel: 'Cartões' },
];

const Ranking: React.FC = () => {
  const { state, updateState } = useAppContext();
  const { currentOrganization, effectivePremiumAccess } = useOrganization();
  const organizationId = currentOrganization?.id;
  const activeFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';

  const [searchParams, setSearchParams] = useSearchParams();
  const catParam = searchParams.get('cat') as RankingCategory | null;

  const [activeCategory, setActiveCategory] = useState<RankingCategory>(() => {
    if (catParam && ['geral', 'pontos', 'artilheiro', 'assistente', 'campeao', 'ralabosta', 'cartoes'].includes(catParam)) {
      return catParam;
    }
    return 'geral';
  });

  useEffect(() => {
    if (catParam && ['geral', 'pontos', 'artilheiro', 'assistente', 'campeao', 'ralabosta', 'cartoes'].includes(catParam)) {
      setActiveCategory(catParam);
    }
  }, [catParam]);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);

  const statePlayersRef = useRef(state.players);
  statePlayersRef.current = state.players;

  // Sincronizar histórico atualizado do Supabase ao abrir o Ranking ou mudar modalidade
  useEffect(() => {
    if (!organizationId) return;
    matchService.getMatchHistoryFromSupabase(organizationId, activeFormat).then(dbMatches => {
      if (dbMatches) {
        const recalculatedPlayers = matchService.recalculatePlayerTotalsFromHistory(statePlayersRef.current, dbMatches);
        updateState({
          history: dbMatches,
          players: recalculatedPlayers
        });
      }
    });
  }, [organizationId, activeFormat, updateState]);

  // Calcular todas as estatísticas consolidadas por jogador a partir do histórico de partidas
  const computedPlayerStats = useMemo<PlayerRankingStats[]>(() => {
    const history = state.history || [];
    const playersMap = new Map<string, PlayerRankingStats>();

    // Inicializar com todos os mensalistas (ou jogadores cadastrados)
    state.players.forEach(p => {
      if (p.category === 'mensalista' || !p.category) {
        playersMap.set(p.id, {
          id: p.id,
          name: p.name,
          photo: p.photo,
          category: p.category || 'mensalista',
          matches: 0,
          goals: 0,
          assists: 0,
          champion: 0,
          vice: 0,
          ralabosta: 0,
          yellowCards: 0,
          blueCards: 0,
          redCards: 0,
          totalCards: 0,
          points: 0
        });
      }
    });

    // Percorrer todas as partidas finalizadas para extrair dados reais
    history.forEach(match => {
      const placements = match.placements || {};
      const totalTeams = match.teams ? match.teams.length : 4;

      if (match.teams && match.playerStats) {
        match.teams.forEach(t => {
          const teamPlace = placements[t.id];
          const isChampion = teamPlace === 1;
          const isVice = teamPlace === 2;
          const isRalabosta = teamPlace === totalTeams || (teamPlace === 4 && totalTeams >= 4);

          t.players.forEach(p => {
            let stats = playersMap.get(p.id);
            if (!stats) {
              stats = {
                id: p.id,
                name: p.name,
                photo: p.photo,
                category: p.category || 'mensalista',
                matches: 0,
                goals: 0,
                assists: 0,
                champion: 0,
                vice: 0,
                ralabosta: 0,
                yellowCards: 0,
                blueCards: 0,
                redCards: 0,
                totalCards: 0,
                points: 0
              };
              playersMap.set(p.id, stats);
            }

            const pMatchStats = match.playerStats[p.id] || {
              goals: 0,
              assists: 0,
              yellowCards: 0,
              blueCards: 0,
              redCards: 0
            };

            stats.matches += 1;
            stats.goals += (pMatchStats.goals || 0);
            stats.assists += (pMatchStats.assists || 0);
            stats.yellowCards += (pMatchStats.yellowCards || 0);
            stats.blueCards += (pMatchStats.blueCards || 0);
            stats.redCards += (pMatchStats.redCards || 0);
            stats.totalCards += ((pMatchStats.yellowCards || 0) + (pMatchStats.blueCards || 0) + (pMatchStats.redCards || 0));

            if (isChampion) stats.champion += 1;
            if (isVice) stats.vice += 1;
            if (isRalabosta) stats.ralabosta += 1;
          });
        });
      }
    });

    // Calcular os Pontos de cada jogador conforme a fórmula oficial:
    // Pontos = (Campeão x 3) + Gols + Assistências + Vice
    playersMap.forEach(stats => {
      stats.points = (stats.champion * 3) + stats.goals + stats.assists + stats.vice;
    });

    return Array.from(playersMap.values());
  }, [state.history, state.players]);

  // Ordenar lista de acordo com o Ranking selecionado
  const sortedPlayers = useMemo(() => {
    const list = [...computedPlayerStats];

    switch (activeCategory) {
      case 'geral':
      case 'pontos':
        return list.sort((a, b) => {
          if (b.points !== a.points) return b.points - a.points;
          if (b.goals !== a.goals) return b.goals - a.goals;
          if (b.champion !== a.champion) return b.champion - a.champion;
          return b.matches - a.matches;
        });

      case 'artilheiro':
        return list.sort((a, b) => {
          if (b.goals !== a.goals) return b.goals - a.goals;
          if (b.assists !== a.assists) return b.assists - a.assists;
          return a.matches - b.matches;
        });

      case 'assistente':
        return list.sort((a, b) => {
          if (b.assists !== a.assists) return b.assists - a.assists;
          if (b.goals !== a.goals) return b.goals - a.goals;
          return a.matches - b.matches;
        });

      case 'campeao':
        return list.sort((a, b) => {
          if (b.champion !== a.champion) return b.champion - a.champion;
          if (b.points !== a.points) return b.points - a.points;
          return b.matches - a.matches;
        });

      case 'ralabosta':
        return list.sort((a, b) => {
          if (b.ralabosta !== a.ralabosta) return b.ralabosta - a.ralabosta;
          return b.matches - a.matches;
        });

      case 'cartoes':
        return list.sort((a, b) => {
          if (b.totalCards !== a.totalCards) return b.totalCards - a.totalCards;
          if (b.redCards !== a.redCards) return b.redCards - a.redCards;
          if (b.blueCards !== a.blueCards) return b.blueCards - a.blueCards;
          return b.yellowCards - a.yellowCards;
        });

      default:
        return list;
    }
  }, [computedPlayerStats, activeCategory]);

  const top1 = sortedPlayers[0] || null;
  const top2 = sortedPlayers[1] || null;
  const top3 = sortedPlayers[2] || null;
  const restList = sortedPlayers.slice(3);

  // Obter valor numérico principal para o pódio conforme a categoria
  const getPrimaryStatDisplay = (p: PlayerRankingStats | null) => {
    if (!p) return '--';
    switch (activeCategory) {
      case 'geral':
      case 'pontos':
        return `${p.points} pts`;
      case 'artilheiro':
        return `${p.goals} ${p.goals === 1 ? 'gol' : 'gols'}`;
      case 'assistente':
        return `${p.assists} ${p.assists === 1 ? 'assist.' : 'assist.'}`;
      case 'campeao':
        return `${p.champion} ${p.champion === 1 ? 'título' : 'títulos'}`;
      case 'ralabosta':
        return `${p.ralabosta} ${p.ralabosta === 1 ? 'RB' : 'RB'}`;
      case 'cartoes':
        return `${p.totalCards} ${p.totalCards === 1 ? 'cartão' : 'cartões'}`;
      default:
        return `${p.points} pts`;
    }
  };

  const formatFirstName = (name?: string) => {
    if (!name) return '--';
    return name.split(' ')[0];
  };

  return (
    <div className="space-y-5 pb-24 max-w-2xl mx-auto px-1 sm:px-2">
      
      {/* 1. CABEÇALHO SUPERIOR DA TELA */}
      <div className="flex justify-between items-center pt-1">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <span>Rankings</span>
          </h1>
          <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-semibold text-cyan-400">Temporada 2026</span>
            <span>•</span>
            <span>Atualizado em tempo real</span>
          </p>
        </div>
        <span className="px-3 py-1 rounded-xl bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan font-black text-xs uppercase tracking-wider shadow-[0_0_8px_rgba(0,240,255,0.15)] flex items-center gap-1.5">
          ⚽ {activeFormat.toUpperCase()}
        </span>
      </div>

      {/* 2. BARRA DE SELEÇÃO DAS 6 CATEGORIAS DE RANKING */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none -mx-1 px-1 select-none">
        {CATEGORIES.map(cat => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                if (!effectivePremiumAccess && cat.id !== 'geral') {
                  setIsPremiumModalOpen(true);
                  return;
                }
                setActiveCategory(cat.id as RankingCategory);
                setSearchParams({ cat: cat.id });
                setIsExpanded(false);
              }}
              className={clsx(
                "px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer border shadow-sm flex-shrink-0 relative overflow-hidden",
                isActive
                  ? "bg-cyan-500/15 text-cyan-400 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.25)]"
                  : "bg-dark-900/90 text-slate-400 border-white/10 hover:border-white/20 hover:text-white"
              )}
            >
              <Icon className={clsx("w-3.5 h-3.5", isActive ? "text-cyan-400" : "text-slate-400")} />
              <span>{cat.label}</span>
              {!effectivePremiumAccess && cat.id !== 'geral' && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-[1px]">
                  <Lock className="w-4 h-4 text-white drop-shadow-md" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. CARD PRINCIPAL DO RANKING ATIVO */}
      <div className="neon-card p-4 sm:p-5 rounded-2xl space-y-5 border border-white/10 bg-gradient-to-b from-[#0b0f1d] via-[#090d1a] to-dark-950 shadow-xl relative overflow-hidden">
        
        {/* Título & Badge de Fórmula (no Ranking Pontos) */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-white/5 pb-3">
          <div>
            <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider block">
              {CATEGORIES.find(c => c.id === activeCategory)?.label}
            </span>
            <span className="text-base font-extrabold text-white">
              {activeCategory === 'geral' && 'Classificação Geral dos Atletas'}
              {activeCategory === 'pontos' && 'Pontuação Oficial'}
              {activeCategory === 'artilheiro' && 'Artilharia da Temporada'}
              {activeCategory === 'assistente' && 'Líderes em Assistências'}
              {activeCategory === 'campeao' && 'Mais Vezes Campeão (Títulos)'}
              {activeCategory === 'ralabosta' && 'Troféu Ralabosta (Último Lugar)'}
              {activeCategory === 'cartoes' && 'Disciplina & Cartões'}
            </span>
          </div>

          {/* Badge da Fórmula Oficial */}
          {activeCategory === 'pontos' && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-black tracking-wide shadow-sm">
              <Zap className="w-3 h-3 text-cyan-400" />
              <span>CP x3 + GO + AS + VC</span>
            </div>
          )}
        </div>

        {/* 4. PÓDIO TOP 3 (2º À ESQUERDA, 1º NO CENTRO MAIOR, 3º À DIREITA) */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-4 pb-2 text-center">
          
          {/* 2º LUGAR (PRATA) */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full border-2 border-slate-300 shadow-[0_0_14px_rgba(203,213,225,0.35)] overflow-hidden bg-dark-900 relative">
              <img 
                src={top2?.photo || DEFAULT_PLAYER_PHOTO} 
                alt={top2?.name || '2nd'} 
                className="w-full h-full object-cover" 
              />
            </div>
            <span className="text-[10px] font-black text-slate-300 uppercase block tracking-wider mt-0.5">
              2º Lugar 🥈
            </span>
            <span className="text-xs font-bold text-white truncate max-w-[85px] sm:max-w-[110px]">
              {formatFirstName(top2?.name)}
            </span>
            <span className="text-xs sm:text-sm font-black text-cyan-400">
              {getPrimaryStatDisplay(top2)}
            </span>
          </div>

          {/* 1º LUGAR (OURO COM COROA NO CENTRO) */}
          <div className="flex flex-col items-center gap-1.5 -mt-6 relative z-10">
            <Crown className="w-6 h-6 text-yellow-400 animate-bounce -mb-1 filter drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]" />
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-3 border-yellow-400 shadow-[0_0_22px_rgba(250,204,21,0.5)] overflow-hidden bg-dark-900 relative">
              <img 
                src={top1?.photo || DEFAULT_PLAYER_PHOTO} 
                alt={top1?.name || '1st'} 
                className="w-full h-full object-cover" 
              />
            </div>
            <span className="text-xs font-black text-yellow-400 uppercase block tracking-wider mt-1">
              1º Lugar 👑
            </span>
            <span className="text-sm font-extrabold text-white truncate max-w-[95px] sm:max-w-[130px]">
              {formatFirstName(top1?.name)}
            </span>
            <span className="text-sm sm:text-base font-black text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.3)]">
              {getPrimaryStatDisplay(top1)}
            </span>
          </div>

          {/* 3º LUGAR (BRONZE) */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full border-2 border-amber-600 shadow-[0_0_14px_rgba(217,119,6,0.35)] overflow-hidden bg-dark-900 relative">
              <img 
                src={top3?.photo || DEFAULT_PLAYER_PHOTO} 
                alt={top3?.name || '3rd'} 
                className="w-full h-full object-cover" 
              />
            </div>
            <span className="text-[10px] font-black text-amber-500 uppercase block tracking-wider mt-0.5">
              3º Lugar 🥉
            </span>
            <span className="text-xs font-bold text-white truncate max-w-[85px] sm:max-w-[110px]">
              {formatFirstName(top3?.name)}
            </span>
            <span className="text-xs sm:text-sm font-black text-cyan-400">
              {getPrimaryStatDisplay(top3)}
            </span>
          </div>

        </div>

        {/* 5. BOTÃO EXPANSÍVEL: "Ver restante dos jogadores" */}
        <div className="pt-2 border-t border-white/5">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full py-3 px-4 rounded-xl bg-dark-900/80 hover:bg-dark-850 border border-white/10 text-cyan-400 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm group"
          >
            <span>{isExpanded ? 'Recolher lista dos jogadores' : `Ver restante dos jogadores (${restList.length})`}</span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-cyan-400 group-hover:-translate-y-0.5 transition-transform" />
            ) : (
              <ChevronDown className="w-4 h-4 text-cyan-400 group-hover:translate-y-0.5 transition-transform" />
            )}
          </button>
        </div>

        {/* 6. LISTA EXPANDIDA DOS DEMAIS JOGADORES (DO 4º LUGAR EM DIANTE) */}
        {isExpanded && (
          <div className="space-y-2 pt-2 animate-fadeIn">
            
            {restList.length === 0 ? (
              <div className="text-center text-xs text-slate-500 py-6">
                Não há mais jogadores registrados com partidas finalizadas.
              </div>
            ) : (
              <>
                {/* Cabeçalho das Colunas Específicas por Categoria */}
                <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-wider px-3 pb-1 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 text-center">#</span>
                    <span>NOME</span>
                  </div>

                  {/* Colunas específicas */}
                  <div className="flex items-center gap-2 sm:gap-3 text-right">
                    {activeCategory === 'geral' && (
                      <>
                        <span className="w-6 sm:w-7 text-center">JG</span>
                        <span className="w-6 sm:w-7 text-center">GO</span>
                        <span className="w-6 sm:w-7 text-center">AS</span>
                        <span className="w-6 sm:w-7 text-center">CP</span>
                        <span className="w-6 sm:w-7 text-center">VC</span>
                        <span className="w-6 sm:w-7 text-center">RB</span>
                      </>
                    )}

                    {/* RANKING PONTOS: JOGOS | PONTOS */}
                    {activeCategory === 'pontos' && (
                      <>
                        <span className="w-14 sm:w-16 text-center">JOGOS</span>
                        <span className="w-16 sm:w-18 text-center text-cyan-400">PONTOS</span>
                      </>
                    )}

                    {/* RANKING ARTILHEIRO: JOGOS | GOLS */}
                    {activeCategory === 'artilheiro' && (
                      <>
                        <span className="w-14 sm:w-16 text-center">JOGOS</span>
                        <span className="w-14 sm:w-16 text-center text-cyan-400">GOLS</span>
                      </>
                    )}

                    {/* RANKING ASSISTENTE: JOGOS | ASSISTÊNCIAS */}
                    {activeCategory === 'assistente' && (
                      <>
                        <span className="w-14 sm:w-16 text-center">JOGOS</span>
                        <span className="w-24 sm:w-28 text-center text-cyan-400">ASSISTÊNCIAS</span>
                      </>
                    )}

                    {/* RANKING CAMPEÃO: JOGOS | TÍTULOS */}
                    {activeCategory === 'campeao' && (
                      <>
                        <span className="w-14 sm:w-16 text-center">JOGOS</span>
                        <span className="w-16 sm:w-20 text-center text-yellow-400">TÍTULOS</span>
                      </>
                    )}

                    {/* RANKING RALABOSTA: JOGOS | RALABOSTA */}
                    {activeCategory === 'ralabosta' && (
                      <>
                        <span className="w-14 sm:w-16 text-center">JOGOS</span>
                        <span className="w-20 sm:w-24 text-center text-red-400">RALABOSTA</span>
                      </>
                    )}

                    {/* RANKING MAIS CARTÃO: JOGOS | AMARELO | AZUL | VERMELHO */}
                    {activeCategory === 'cartoes' && (
                      <>
                        <span className="w-12 sm:w-14 text-center">JOGOS</span>
                        <span className="w-14 sm:w-16 text-center text-yellow-400">AMARELO</span>
                        <span className="w-12 sm:w-14 text-center text-blue-400">AZUL</span>
                        <span className="w-16 sm:w-18 text-center text-red-400">VERMELHO</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Linhas dos Jogadores */}
                {restList.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-2.5 sm:p-3 rounded-xl bg-dark-900/90 border border-white/5 hover:border-white/10 flex justify-between items-center text-xs transition"
                  >
                    {/* Identidade do Jogador (# + Foto + Nome) */}
                    <div className="flex items-start gap-2 min-w-[70px] sm:min-w-[90px] pr-2">
                      <span className="text-slate-400 font-bold text-[11px] w-5 text-center flex-shrink-0 mt-2">
                        {idx + 4}º
                      </span>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-8 h-8 rounded-full border border-white/10 overflow-hidden flex-shrink-0 bg-dark-950">
                          <img 
                            src={p.photo || DEFAULT_PLAYER_PHOTO} 
                            alt={p.name} 
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        <span className="font-bold text-white text-[10px] sm:text-xs text-center leading-tight truncate max-w-[55px] sm:max-w-[70px]">
                          {formatFirstName(p.name)}
                        </span>
                      </div>
                    </div>

                    {/* Dados das Colunas */}
                    <div className="flex items-center gap-2 sm:gap-3 text-right flex-shrink-0">
                      
                      {/* RANKING GERAL: JG | GO | AS | CP | VC | RB */}
                      {activeCategory === 'geral' && (
                        <>
                          <span className="w-6 sm:w-7 text-center text-slate-400 font-semibold">{p.matches}</span>
                          <span className="w-6 sm:w-7 text-center text-slate-300 font-bold">{p.goals}</span>
                          <span className="w-6 sm:w-7 text-center text-slate-300 font-bold">{p.assists}</span>
                          <span className="w-6 sm:w-7 text-center text-yellow-400 font-black">{p.champion}</span>
                          <span className="w-6 sm:w-7 text-center text-slate-300 font-semibold">{p.vice}</span>
                          <span className="w-6 sm:w-7 text-center text-red-400 font-semibold">{p.ralabosta}</span>
                        </>
                      )}

                      {/* RANKING PONTOS: JOGOS | PONTOS (Apenas números) */}
                      {activeCategory === 'pontos' && (
                        <>
                          <span className="w-14 sm:w-16 text-center text-slate-400 font-semibold">{p.matches}</span>
                          <span className="w-16 sm:w-18 text-center text-cyan-400 font-black text-xs sm:text-sm">{p.points}</span>
                        </>
                      )}

                      {/* RANKING ARTILHEIRO: JOGOS | GOLS (Apenas números) */}
                      {activeCategory === 'artilheiro' && (
                        <>
                          <span className="w-14 sm:w-16 text-center text-slate-400 font-semibold">{p.matches}</span>
                          <span className="w-14 sm:w-16 text-center text-cyan-400 font-black text-xs sm:text-sm">{p.goals}</span>
                        </>
                      )}

                      {/* RANKING ASSISTENTE: JOGOS | ASSISTÊNCIAS (Apenas números) */}
                      {activeCategory === 'assistente' && (
                        <>
                          <span className="w-14 sm:w-16 text-center text-slate-400 font-semibold">{p.matches}</span>
                          <span className="w-24 sm:w-28 text-center text-cyan-400 font-black text-xs sm:text-sm">{p.assists}</span>
                        </>
                      )}

                      {/* RANKING CAMPEÃO: JOGOS | TÍTULOS (Apenas números) */}
                      {activeCategory === 'campeao' && (
                        <>
                          <span className="w-14 sm:w-16 text-center text-slate-400 font-semibold">{p.matches}</span>
                          <span className="w-16 sm:w-20 text-center text-yellow-400 font-black text-xs sm:text-sm">{p.champion}</span>
                        </>
                      )}

                      {/* RANKING RALABOSTA: JOGOS | RALABOSTA (Apenas números) */}
                      {activeCategory === 'ralabosta' && (
                        <>
                          <span className="w-14 sm:w-16 text-center text-slate-400 font-semibold">{p.matches}</span>
                          <span className="w-20 sm:w-24 text-center text-red-400 font-black text-xs sm:text-sm">{p.ralabosta}</span>
                        </>
                      )}

                      {/* RANKING MAIS CARTÃO: JOGOS | AMARELO | AZUL | VERMELHO (Apenas números) */}
                      {activeCategory === 'cartoes' && (
                        <>
                          <span className="w-12 sm:w-14 text-center text-slate-400 font-semibold">{p.matches}</span>
                          <span className="w-14 sm:w-16 text-center text-yellow-400 font-black">{p.yellowCards}</span>
                          <span className="w-12 sm:w-14 text-center text-blue-400 font-black">{p.blueCards}</span>
                          <span className="w-16 sm:w-18 text-center text-red-400 font-black">{p.redCards}</span>
                        </>
                      )}

                    </div>
                  </div>
                ))}
              </>
            )}

          </div>
        )}

      </div>

      <PremiumFeatureModal 
        isOpen={isPremiumModalOpen} 
        onClose={() => setIsPremiumModalOpen(false)} 
      />
    </div>
  );
};

export default Ranking;
