import { supabase } from '../lib/supabase';
import type { MatchStats, PlayerStats, Team, LegacyPlayer, MatchFormat } from '../types';

// Histórico de partidas do modo de testes em memória
let memoryDemoMatches: MatchStats[] = [];

export const matchService = {
  /**
   * Salva ou atualiza a partida completa no Supabase
   * (Tabelas: matches, match_players, match_player_stats)
   */
  async saveMatchToSupabase(match: MatchStats, organizationId?: string): Promise<void> {
    if (!organizationId) {
      console.warn('saveMatchToSupabase: organizationId não fornecido, operando em modo offline/local.');
      return;
    }

    if (organizationId === 'demo-org-id') {
      const idx = memoryDemoMatches.findIndex(m => m.id === match.id);
      if (idx !== -1) {
        memoryDemoMatches[idx] = { ...match };
      } else {
        memoryDemoMatches = [match, ...memoryDemoMatches];
      }
      console.log('[DEMO MODE] saveMatchToSupabase salvo em memória com sucesso:', match.id, 'Formato:', match.format);
      return;
    }

    try {
      // 1. Upsert na tabela 'matches'
      const matchRow = {
        id: match.id,
        organization_id: organizationId,
        status: match.status || 'in_progress',
        format: match.format,
        location: match.location || 'Arena Ouro Preto',
        match_date: match.date,
        updated_at: new Date().toISOString()
      };

      const { error: matchError } = await supabase
        .from('matches')
        .upsert(matchRow, { onConflict: 'id' });

      if (matchError) {
        console.error('Erro ao salvar matches no Supabase:', matchError);
      }

      // 2. Salvar jogadores da partida em 'match_players'
      if (match.teams && match.teams.length > 0) {
        const matchPlayersRows: any[] = [];
        match.teams.forEach(t => {
          t.players.forEach(p => {
            // Ignorar IDs fictícios de teste local se o Supabase exigir UUIDs reais
            matchPlayersRows.push({
              organization_id: organizationId,
              match_id: match.id,
              player_id: p.id,
              team_name: t.name
            });
          });
        });

        if (matchPlayersRows.length > 0) {
          // Deleta anteriores da mesma partida e reinsere para manter limpo
          await supabase.from('match_players').delete().eq('match_id', match.id);
          const { error: mpError } = await supabase.from('match_players').insert(matchPlayersRows);
          if (mpError) {
            console.error('Erro ao salvar match_players no Supabase:', mpError);
          }
        }
      }

      // 3. Salvar estatísticas em 'match_player_stats'
      if (match.playerStats) {
        const statsRows = Object.values(match.playerStats).map(st => ({
          organization_id: organizationId,
          match_id: match.id,
          player_id: st.playerId,
          goals: st.goals || 0,
          assists: st.assists || 0,
          yellow_cards: st.yellowCards || 0,
          blue_cards: st.blueCards || 0,
          red_cards: st.redCards || 0,
          updated_at: new Date().toISOString()
        }));

        if (statsRows.length > 0) {
          // Deleta anteriores da mesma partida e reinsere para consistência total
          await supabase.from('match_player_stats').delete().eq('match_id', match.id);
          const { error: statsError } = await supabase.from('match_player_stats').insert(statsRows);
          if (statsError) {
            console.error('Erro ao salvar match_player_stats no Supabase:', statsError);
          }
        }
      }
    } catch (err) {
      console.error('Falha geral ao sincronizar com Supabase:', err);
    }
  },

  /**
   * Atualiza estatística de um único jogador em uma partida no Supabase
   */
  async updatePlayerStatInSupabase(
    matchId: string,
    playerId: string,
    stats: PlayerStats,
    organizationId?: string
  ): Promise<void> {
    if (!organizationId || organizationId === 'demo-org-id') return;

    try {
      const statRow = {
        organization_id: organizationId,
        match_id: matchId,
        player_id: playerId,
        goals: stats.goals || 0,
        assists: stats.assists || 0,
        yellow_cards: stats.yellowCards || 0,
        blue_cards: stats.blueCards || 0,
        red_cards: stats.redCards || 0,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('match_player_stats')
        .upsert(statRow, { onConflict: 'match_id,player_id' });

      if (error) {
        console.error('Erro ao atualizar match_player_stats no Supabase:', error);
      }
    } catch (err) {
      console.error('Erro ao atualizar estatística no Supabase:', err);
    }
  },

  /**
   * Carrega partidas finalizadas do Supabase
   */
  async getMatchHistoryFromSupabase(organizationId?: string, format?: MatchFormat): Promise<MatchStats[]> {
    if (!organizationId) return [];
    const targetFormat = format || 'Fut7';

    if (organizationId === 'demo-org-id') {
      return memoryDemoMatches.filter(m => (m.format || 'Fut7') === targetFormat);
    }

    try {
      let query = supabase
        .from('matches')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('status', 'finished');

      if (targetFormat === 'Fut7') {
        query = query.or('format.eq.Fut7,format.is.null');
      } else {
        query = query.eq('format', targetFormat);
      }

      const { data: matchesData, error: matchesError } = await query.order('created_at', { ascending: false });

      if (matchesError || !matchesData || matchesData.length === 0) {
        return [];
      }

      // Buscar todos match_players e match_player_stats dessas partidas
      const matchIds = matchesData.map(m => m.id);

      const [mpRes, statsRes, playersRes] = await Promise.all([
        supabase.from('match_players').select('*').in('match_id', matchIds),
        supabase.from('match_player_stats').select('*').in('match_id', matchIds),
        supabase.from('players').select('*').eq('organization_id', organizationId)
      ]);

      const playersMap = new Map<string, any>((playersRes.data || []).map(p => [p.id, p]));
      const statsMap = new Map<string, PlayerStats>();
      (statsRes.data || []).forEach(st => {
        const key = `${st.match_id}_${st.player_id}`;
        statsMap.set(key, {
          playerId: st.player_id,
          goals: st.goals || 0,
          assists: st.assists || 0,
          yellowCards: st.yellow_cards || 0,
          blueCards: st.blue_cards || 0,
          redCards: st.red_cards || 0
        });
      });

      const matchPlayersGrouped = new Map<string, any[]>();
      (mpRes.data || []).forEach(mp => {
        const list = matchPlayersGrouped.get(mp.match_id) || [];
        list.push(mp);
        matchPlayersGrouped.set(mp.match_id, list);
      });

      const result: MatchStats[] = matchesData.map(m => {
        const mpList = matchPlayersGrouped.get(m.id) || [];
        
        // Agrupar por team_name
        const teamsMap = new Map<string, LegacyPlayer[]>();
        const playerStatsForMatch: Record<string, PlayerStats> = {};

        mpList.forEach(mp => {
          const rawPlayer = playersMap.get(mp.player_id) || {
            id: mp.player_id,
            name: 'Jogador',
            position: 'goleiro',
            category: 'mensalista'
          };

          const pStats = statsMap.get(`${m.id}_${mp.player_id}`) || {
            playerId: mp.player_id,
            goals: 0,
            assists: 0,
            yellowCards: 0,
            blueCards: 0,
            redCards: 0
          };
          playerStatsForMatch[mp.player_id] = pStats;

          const legacyP: LegacyPlayer = {
            id: rawPlayer.id,
            name: rawPlayer.name,
            nickname: rawPlayer.nickname || '',
            position: (rawPlayer.position || 'goleiro').toLowerCase(),
            category: (rawPlayer.category || 'mensalista').toLowerCase(),
            value: rawPlayer.daily_value || 0,
            photo: rawPlayer.photo_url || undefined,
            matches: 0,
            goals: pStats.goals,
            assists: pStats.assists,
            yellowCards: pStats.yellowCards,
            blueCards: pStats.blueCards,
            redCards: pStats.redCards
          };

          const tName = mp.team_name || 'Time 1';
          const teamList = teamsMap.get(tName) || [];
          teamList.push(legacyP);
          teamsMap.set(tName, teamList);
        });

        const teams: Team[] = Array.from(teamsMap.entries()).map(([name, pList], idx) => ({
          id: `team-${m.id}-${idx + 1}`,
          name,
          color: idx === 0 ? '#ff0055' : idx === 1 ? '#00e5ff' : idx === 2 ? '#ffb700' : '#00ff66',
          players: pList
        }));

        const placements: Record<string, number> = {};
        teams.forEach((t, idx) => {
          placements[t.id] = idx + 1;
        });

        return {
          id: m.id,
          date: m.match_date || m.created_at,
          location: m.location || 'Arena Ouro Preto',
          format: m.format || 'Fut7',
          status: m.status || 'finished',
          teams,
          playerStats: playerStatsForMatch,
          placements,
          totalPlayers: mpList.length,
          createdAt: m.created_at,
          updatedAt: m.updated_at
        };
      });

      return result;
    } catch (err) {
      console.error('Erro ao buscar histórico do Supabase:', err);
      return [];
    }
  },

  /**
   * Recalcula os totais dos jogadores (gols, assistências, cartões)
   * diretamente da soma de todas as partidas finalizadas (Histórico).
   * Isso assegura que Ranking, Dashboard e Relatórios sempre reflitam
   * a única fonte da verdade, sem duplicar dados.
   */
  recalculatePlayerTotalsFromHistory(players: LegacyPlayer[], history: MatchStats[]): LegacyPlayer[] {
    // 1. Criar mapa de acumuladores zerados
    const accum = new Map<string, {
      matches: number;
      goals: number;
      assists: number;
      yellowCards: number;
      blueCards: number;
      redCards: number;
    }>();

    // 2. Somar cada partida do histórico
    (history || []).forEach(match => {
      if (match.playerStats) {
        Object.entries(match.playerStats).forEach(([playerId, st]) => {
          const current = accum.get(playerId) || {
            matches: 0,
            goals: 0,
            assists: 0,
            yellowCards: 0,
            blueCards: 0,
            redCards: 0
          };

          current.matches += 1;
          current.goals += (st.goals || 0);
          current.assists += (st.assists || 0);
          current.yellowCards += (st.yellowCards || 0);
          current.blueCards += (st.blueCards || 0);
          current.redCards += (st.redCards || 0);

          accum.set(playerId, current);
        });
      }
    });

    // 3. Atualizar cada jogador com seu total recalculado
    return players.map(p => {
      const stats = accum.get(p.id) || {
        matches: 0,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        blueCards: 0,
        redCards: 0
      };

      return {
        ...p,
        matches: stats.matches,
        goals: stats.goals,
        assists: stats.assists,
        yellowCards: stats.yellowCards,
        blueCards: stats.blueCards,
        redCards: stats.redCards
      };
    });
  }
};
