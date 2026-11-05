import { supabase } from '../lib/supabase';
import type { Player, MatchFormat } from '../types';
import { DEV_TEST_PLAYERS } from '../data/devTestPlayers';
import { isGoalkeeper } from '../utils/positionColors';

// Estado local de jogadores para o modo de testes em memória
let memoryDemoPlayers = [...DEV_TEST_PLAYERS];

export const playerService = {
  async getPlayers(organizationId: string, format?: MatchFormat): Promise<Player[]> {
    const targetFormat = format || 'Fut7';

    if (organizationId === 'demo-org-id') {
      return memoryDemoPlayers.filter(p => (p.game_format || 'Fut7') === targetFormat);
    }

    try {
      let query = supabase
        .from('players')
        .select('*')
        .eq('organization_id', organizationId);

      if (targetFormat === 'Fut7') {
        // Registros históricos ou sem formato definido pertencem por padrão ao Fut7
        query = query.or('game_format.eq.Fut7,game_format.is.null');
      } else {
        query = query.eq('game_format', targetFormat);
      }

      const { data, error } = await query.order('name');

      if (error) {
        console.warn('Filtro por game_format falhou (tabela pode não ter coluna antes da migration):', error.message);
        // Fallback de compatibilidade
        const fallback = await supabase
          .from('players')
          .select('*')
          .eq('organization_id', organizationId)
          .order('name');
        return (fallback.data || []) as Player[];
      }

      return data as Player[];
    } catch (err) {
      console.error('Erro ao buscar jogadores:', err);
      throw err;
    }
  },

  async createPlayer(playerData: Partial<Player>, organizationId: string, format?: MatchFormat): Promise<Player> {
    const targetFormat = format || playerData.game_format || 'Fut7';

    if (organizationId === 'demo-org-id') {
      const newPlayer: Player = {
        id: `demo-p-${Date.now()}`,
        organization_id: organizationId,
        name: playerData.name || 'Jogador Teste',
        nickname: playerData.nickname || null,
        position: playerData.position || 'Meia',
        category: (playerData.category || 'mensalista').toLowerCase().trim(),
        daily_value: playerData.daily_value ?? 50,
        photo_url: playerData.photo_url || null,
        birth_date: playerData.birth_date || null,
        game_format: targetFormat,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      memoryDemoPlayers = [newPlayer, ...memoryDemoPlayers];
      return newPlayer;
    }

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
      // Se falhar por ausência da coluna game_format antes da migration, retenta sem a coluna
      delete insertData.game_format;
      const res = await supabase.from('players').insert([insertData]).select().single();
      if (res.error) {
        console.error('Erro ao criar jogador:', res.error);
        throw res.error;
      }
      data = res.data;
    }

    return data as Player;
  },

  async updatePlayer(id: string, playerData: Partial<Player>, organizationId: string): Promise<Player> {
    if (organizationId === 'demo-org-id') {
      const idx = memoryDemoPlayers.findIndex(p => p.id === id);
      if (idx !== -1) {
        memoryDemoPlayers[idx] = {
          ...memoryDemoPlayers[idx],
          ...playerData,
        };
        return memoryDemoPlayers[idx];
      }
      return { id, organization_id: organizationId, ...playerData } as Player;
    }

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
      console.error('Erro ao atualizar jogador:', error);
      throw error;
    }

    return data as Player;
  },

  async uploadPhoto(file: File, organizationId: string): Promise<string> {
    if (organizationId === 'demo-org-id') {
      return URL.createObjectURL(file);
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${organizationId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('players')
      .upload(fileName, file);

    if (uploadError) {
      console.error('Erro ao fazer upload da foto:', uploadError);
      throw new Error('Erro ao fazer upload da foto. Verifique se a foto tem um formato compatível e se não excedeu o limite de uso.');
    }

    const { data } = supabase.storage
      .from('players')
      .getPublicUrl(fileName);

    return data.publicUrl;
  },

  async deletePlayer(id: string, organizationId: string): Promise<void> {
    if (organizationId === 'demo-org-id') {
      memoryDemoPlayers = memoryDemoPlayers.filter(p => p.id !== id);
      return;
    }

    const { error } = await supabase
      .from('players')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId);

    if (error) {
      console.error('Erro ao excluir jogador:', error);
      throw error;
    }
  },

  async updateDefaultValues(organizationId: string, mensalistaVal: number, diaristaVal: number): Promise<void> {
    if (organizationId === 'demo-org-id') {
      memoryDemoPlayers = memoryDemoPlayers.map(p => {
        if (isGoalkeeper(p.position)) return { ...p, daily_value: 0 };
        const cat = (p.category || '').toLowerCase().trim();
        if (cat === 'mensalista') return { ...p, daily_value: mensalistaVal };
        if (cat === 'diarista') return { ...p, daily_value: diaristaVal };
        return p;
      });
      return;
    }

    try {
      await supabase
        .from('players')
        .update({ daily_value: mensalistaVal })
        .eq('organization_id', organizationId)
        .ilike('category', 'mensalista')
        .not('position', 'ilike', 'goleiro');

      await supabase
        .from('players')
        .update({ daily_value: diaristaVal })
        .eq('organization_id', organizationId)
        .ilike('category', 'diarista')
        .not('position', 'ilike', 'goleiro');
    } catch (err) {
      console.warn('Erro ao atualizar valores no Supabase:', err);
    }
  }
};
