import { supabase } from '../lib/supabase';
import type { Player } from '../types';

export const playerService = {
  async getPlayers(organizationId: string): Promise<Player[]> {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('organization_id', organizationId)
      .order('name');

    if (error) {
      console.error('Erro ao buscar jogadores:', error);
      throw error;
    }

    return data as Player[];
  },

  async createPlayer(playerData: Partial<Player>, organizationId: string): Promise<Player> {
    const insertData = {
      organization_id: organizationId,
      name: playerData.name,
      nickname: playerData.nickname || null,
      position: playerData.position || null,
      category: playerData.category || null,
      daily_value: playerData.daily_value || 0,
      photo_url: playerData.photo_url || null,
    };

    const { data, error } = await supabase
      .from('players')
      .insert([insertData])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar jogador:', error);
      throw error;
    }

    return data as Player;
  },

  async updatePlayer(id: string, playerData: Partial<Player>, organizationId: string): Promise<Player> {
    const updateData = {
      name: playerData.name,
      nickname: playerData.nickname,
      position: playerData.position,
      category: playerData.category,
      daily_value: playerData.daily_value,
      photo_url: playerData.photo_url,
    };

    const { data, error } = await supabase
      .from('players')
      .update(updateData)
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar jogador:', error);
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
      throw new Error('Erro ao fazer upload da foto. Verifique se a foto tem um formato compatível e se não excedeu o limite de uso.');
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

    if (error) {
      console.error('Erro ao excluir jogador:', error);
      throw error;
    }
  }
};
