import { useMemo } from 'react';
import { useAppContext } from '../store/AppContext';

export interface PlayerRankingStats {
  id: string;
  name: string;
  photo?: string;
  category: string;
  matches: number;
  goals: number;
  assists: number;
  champion: number;
  vice: number;
  ralabosta: number;
  yellowCards: number;
  blueCards: number;
  redCards: number;
  totalCards: number;
  points: number;
}

export function useRankings() {
  const { state } = useAppContext();

  const computedPlayerStats = useMemo<PlayerRankingStats[]>(() => {
    const history = state.history || [];
    const playersMap = new Map<string, PlayerRankingStats>();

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

            const pMatchStats = match.playerStats[p.id] || { goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 };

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

    playersMap.forEach(stats => {
      stats.points = (stats.champion * 3) + stats.goals + stats.assists + stats.vice;
    });

    return Array.from(playersMap.values());
  }, [state.history, state.players]);

  const rankingGeral = useMemo(() => {
    return [...computedPlayerStats].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goals !== a.goals) return b.goals - a.goals;
      if (b.champion !== a.champion) return b.champion - a.champion;
      return b.matches - a.matches;
    });
  }, [computedPlayerStats]);

  const rankingGols = useMemo(() => {
    return [...computedPlayerStats].sort((a, b) => {
      if (b.goals !== a.goals) return b.goals - a.goals;
      if (b.assists !== a.assists) return b.assists - a.assists;
      return a.matches - b.matches;
    });
  }, [computedPlayerStats]);

  const rankingAssistencias = useMemo(() => {
    return [...computedPlayerStats].sort((a, b) => {
      if (b.assists !== a.assists) return b.assists - a.assists;
      if (b.goals !== a.goals) return b.goals - a.goals;
      return a.matches - b.matches;
    });
  }, [computedPlayerStats]);

  const rankingCampeoes = useMemo(() => {
    return [...computedPlayerStats].sort((a, b) => {
      if (b.champion !== a.champion) return b.champion - a.champion;
      if (b.points !== a.points) return b.points - a.points;
      return b.matches - a.matches;
    });
  }, [computedPlayerStats]);

  const rankingRalabosta = useMemo(() => {
    return [...computedPlayerStats].sort((a, b) => {
      if (b.ralabosta !== a.ralabosta) return b.ralabosta - a.ralabosta;
      return b.matches - a.matches;
    });
  }, [computedPlayerStats]);

  return {
    computedPlayerStats,
    rankingGeral,
    rankingPontos: rankingGeral,
    rankingGols,
    rankingAssistencias,
    rankingCampeoes,
    rankingRalabosta
  };
}
