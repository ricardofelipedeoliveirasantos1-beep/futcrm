import { supabase } from '../lib/supabase';
import type { Player, MatchFormat } from '../types';
import { isGoalkeeper } from '../utils/positionColors';

export const playerService = {
  async getPlayers(organizationId: string, format?: MatchFormat): Promise<Player[]> {
    const targetFormat = format || 'Fut7';

    let query = supabase
      .from('players')
      .select('*')
      .eq('organization_id', organizationId);

    if (targetFormat === 'Fut7') {
      query = query.or('game_format.eq.Fut7,game_format.is.null');
    } else {
      query = query.eq('game_format', targetFormat);
    }

    const { data, error } = await query.order('name');

    if (error) {
      console.warn('Filtro por game_format falhou (fallback sem coluna):', error.message);
      const fallback = await supabase
        .from('players')
        .select('*')
        .eq('organization_id', organizationId)
        .order('name');
      if (fallback.error) throw fallback.error;
      return (fallback.data || []) as Player[];
    }

    return (data || []) as Player[];
  },

  async createPlayer(playerData: Partial<Player>, organizationId: string, format?: MatchFormat): Promise<Player> {
    const targetFormat = format || playerData.game_format || 'Fut7';
    const insertData: any = {
      organization_id: organizationId,
      name: playerData.name,
      nickname: playerData.nickname || null,
      position: playerData.position || null,
      category: playerData.category || null,
      daily_value: playerData.daily_value || 0,
      photo_url: playerData.photo_url || null,
      birth_date: playerData.birth_date || null,
      game_format: targetFormat,
    };

    let { data, error } = await supabase
      .from('players')
      .insert([insertData])
      .select()
      .single();

    if (error) {
      delete insertData.game_format;
      const res = await supabase.from('players').insert([insertData]).select().single();
      if (res.error) throw res.error;
      data = res.data;
    }

    return data as Player;
  },

  async updatePlayer(id: string, playerData: Partial<Player>, organizationId: string): Promise<Player> {
    const updateData: any = {
      name: playerData.name,
      nickname: playerData.nickname,
      position: playerData.position,
      category: playerData.category,
      daily_value: playerData.daily_value,
      photo_url: playerData.photo_url,
      birth_date: playerData.birth_date,
    };
    if (playerData.game_format) {
      updateData.game_format = playerData.game_format;
    }

    let { data, error } = await supabase
      .from('players')
      .update(updateData)
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single();

    if (error && updateData.game_format) {
      delete updateData.game_format;
      const res = await supabase
        .from('players')
        .update(updateData)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (res.error) throw res.error;
      data = res.data;
    } else if (error) {
      throw error;
    }

    return data as Player;
  },

  async uploadPhoto(file: File, organizationId: string): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${organizationId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('players')
      .upload(fileName, file);

    if (uploadError) {
      console.error('Erro ao fazer upload da foto:', uploadError);
      throw new Error('Erro ao fazer upload da foto. Verifique o formato e o tamanho do arquivo.');
    }

    const { data } = supabase.storage
      .from('players')
      .getPublicUrl(fileName);

    return data.publicUrl;
  },

  async deletePlayer(id: string, organizationId: string): Promise<void> {
    const { error } = await supabase
      .from('players')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId);

    if (error) throw error;
  },

  async updateDefaultValues(organizationId: string, mensalistaVal: number, diaristaVal: number): Promise<void> {
    const { data: players, error } = await supabase
      .from('players')
      .select('id, position, category')
      .eq('organization_id', organizationId);

    if (error) throw error;

    const updates = (players || [])
      .filter((p: any) => !isGoalkeeper(p.position))
      .map((p: any) => {
        const cat = (p.category || '').toLowerCase().trim();
        if (cat === 'mensalista') return { id: p.id, daily_value: mensalistaVal };
        if (cat === 'diarista') return { id: p.id, daily_value: diaristaVal };
        return null;
      })
      .filter(Boolean) as { id: string; daily_value: number }[];

    for (const upd of updates) {
      const { error: upErr } = await supabase.from('players').update({ daily_value: upd.daily_value }).eq('id', upd.id).eq('organization_id', organizationId);
      if (upErr) throw upErr;
    }
  },
};
