import { supabase } from '../lib/supabase';
import type { MatchStats, PlayerStats, Team, LegacyPlayer, MatchFormat } from '../types';

export const matchService = {
  async saveMatchToSupabase(match: MatchStats, organizationId?: string): Promise<void> {
    if (!organizationId) {
      throw new Error('organizationId é obrigatório para salvar a partida.');
    }

    const matchRow = {
      id: match.id,
      organization_id: organizationId,
      status: match.status || 'in_progress',
      format: match.format,
      location: match.location || 'Arena Ouro Preto',
      match_date: match.date,
      updated_at: new Date().toISOString(),
    };

    const { error: matchError } = await supabase
      .from('matches')
      .upsert(matchRow, { onConflict: 'id' });
    if (matchError) throw matchError;

    if (match.teams && match.teams.length > 0) {
      const matchPlayersRows: any[] = [];
      match.teams.forEach((t) => {
        t.players.forEach((p) => {
          matchPlayersRows.push({
            organization_id: organizationId,
            match_id: match.id,
            player_id: p.id,
            team_name: t.name,
          });
        });
      });

      if (matchPlayersRows.length > 0) {
        const { error: delErr } = await supabase.from('match_players').delete().eq('match_id', match.id);
        if (delErr) throw delErr;
        const { error: mpError } = await supabase.from('match_players').insert(matchPlayersRows);
        if (mpError) throw mpError;
      }
    }

    if (match.playerStats) {
      const statsRows = Object.values(match.playerStats).map((st) => ({
        organization_id: organizationId,
        match_id: match.id,
        player_id: st.playerId,
        goals: st.goals || 0,
        assists: st.assists || 0,
        yellow_cards: st.yellowCards || 0,
        blue_cards: st.blueCards || 0,
        red_cards: st.redCards || 0,
        updated_at: new Date().toISOString(),
      }));

      if (statsRows.length > 0) {
        const { error: delStatsErr } = await supabase.from('match_player_stats').delete().eq('match_id', match.id);
        if (delStatsErr) throw delStatsErr;
        const { error: statsError } = await supabase.from('match_player_stats').insert(statsRows);
        if (statsError) throw statsError;
      }
    }
  },

  async updatePlayerStatInSupabase(
    matchId: string,
    playerId: string,
    stats: PlayerStats,
    organizationId?: string
  ): Promise<void> {
    if (!organizationId) return;

    const statRow = {
      organization_id: organizationId,
      match_id: matchId,
      player_id: playerId,
      goals: stats.goals || 0,
      assists: stats.assists || 0,
      yellow_cards: stats.yellowCards || 0,
      blue_cards: stats.blueCards || 0,
      red_cards: stats.redCards || 0,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('match_player_stats')
      .upsert(statRow, { onConflict: 'match_id,player_id' });

    if (error) throw error;
  },

  async getMatchHistoryFromSupabase(organizationId?: string, format?: MatchFormat): Promise<MatchStats[]> {
    if (!organizationId) return [];
    const targetFormat = format || 'Fut7';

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
    if (matchesError) throw matchesError;
    if (!matchesData || matchesData.length === 0) return [];

    const matchIds = matchesData.map((m) => m.id);
    const [mpRes, statsRes, playersRes] = await Promise.all([
      supabase.from('match_players').select('*').in('match_id', matchIds),
      supabase.from('match_player_stats').select('*').in('match_id', matchIds),
      supabase.from('players').select('*').eq('organization_id', organizationId),
    ]);

    if (mpRes.error) throw mpRes.error;
    if (statsRes.error) throw statsRes.error;
    if (playersRes.error) throw playersRes.error;

    const playersMap = new Map<string, any>((playersRes.data || []).map((p: any) => [p.id, p]));
    const statsMap = new Map<string, PlayerStats>();
    (statsRes.data || []).forEach((st: any) => {
      const key = `${st.match_id}_${st.player_id}`;
      statsMap.set(key, {
        playerId: st.player_id,
        goals: st.goals || 0,
        assists: st.assists || 0,
        yellowCards: st.yellow_cards || 0,
        blueCards: st.blue_cards || 0,
        redCards: st.red_cards || 0,
      });
    });

    const matchPlayersByMatch = new Map<string, any[]>();
    (mpRes.data || []).forEach((mp: any) => {
      const arr = matchPlayersByMatch.get(mp.match_id) || [];
      arr.push(mp);
      matchPlayersByMatch.set(mp.match_id, arr);
    });

    return matchesData.map((m: any) => {
      const mPlayers = matchPlayersByMatch.get(m.id) || [];
      const teamsMap = new Map<string, Team>();

      mPlayers.forEach((mp: any) => {
        const teamName = mp.team_name || 'Time';
        const teamId = `team-${teamName.replace(/\s+/g, '-').toLowerCase()}`;
        if (!teamsMap.has(teamId)) {
          teamsMap.set(teamId, { id: teamId, name: teamName, color: '#00f0ff', players: [] });
        }
        const pData = playersMap.get(mp.player_id);
        const legacyPlayer: LegacyPlayer = {
          id: mp.player_id,
          name: pData?.name || 'Jogador',
          nickname: pData?.nickname || '',
          position: (pData?.position || 'goleiro').toLowerCase(),
          category: (pData?.category || 'mensalista').toLowerCase(),
          value: pData?.daily_value || 0,
          photo: pData?.photo_url || undefined,
          matches: 0,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          blueCards: 0,
          redCards: 0,
        };
        teamsMap.get(teamId)!.players.push(legacyPlayer);
      });

      const playerStats: Record<string, PlayerStats> = {};
      mPlayers.forEach((mp: any) => {
        const key = `${m.id}_${mp.player_id}`;
        const st = statsMap.get(key);
        playerStats[mp.player_id] = st || {
          playerId: mp.player_id,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          blueCards: 0,
          redCards: 0,
        };
      });

      return {
        id: m.id,
        date: m.match_date,
        location: m.location || 'Arena Ouro Preto',
        format: (m.format || 'Fut7') as MatchFormat,
        status: (m.status || 'finished') as any,
        teams: Array.from(teamsMap.values()),
        playerStats,
        placements: {},
        createdAt: m.created_at,
        updatedAt: m.updated_at,
      } as MatchStats;
    });
  },

  recalculatePlayerTotalsFromHistory(players: LegacyPlayer[], history: MatchStats[]): LegacyPlayer[] {
    return players.map((p) => {
      let matches = 0;
      let goals = 0;
      let assists = 0;
      let yellowCards = 0;
      let blueCards = 0;
      let redCards = 0;

      history.forEach((match) => {
        const inMatch = match.teams?.some((t) => t.players.some((tp) => tp.id === p.id));
        if (inMatch) {
          matches += 1;
          const st = match.playerStats?.[p.id];
          if (st) {
            goals += st.goals || 0;
            assists += st.assists || 0;
            yellowCards += st.yellowCards || 0;
            blueCards += st.blueCards || 0;
            redCards += st.redCards || 0;
          }
        }
      });

      return { ...p, matches, goals, assists, yellowCards, blueCards, redCards };
    });
  },
};
