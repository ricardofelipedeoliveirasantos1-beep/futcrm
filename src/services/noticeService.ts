import { supabase } from '../lib/supabase';
import type { Announcement, AnnouncementType } from '../types';

const DB_TYPE_MAP: Record<AnnouncementType, string> = {
  GRAVE: 'grave',
  IMPORTANTE: 'importante',
  NORMAL: 'normal',
};

const DB_TYPE_REVERSE: Record<string, AnnouncementType> = {
  grave: 'GRAVE',
  importante: 'IMPORTANTE',
  normal: 'NORMAL',
};

interface NoticeRow {
  id: string;
  organization_id: string;
  title: string;
  content: string;
  importance: string;
  created_at: string;
  updated_at: string;
}

function rowToAnnouncement(row: NoticeRow): Announcement {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    type: DB_TYPE_REVERSE[row.importance] || 'NORMAL',
    organization_id: row.organization_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export const noticeService = {
  async getNotices(organizationId: string): Promise<Announcement[]> {
    const { data, error } = await supabase
      .from('notices')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar avisos:', error);
      throw error;
    }

    return (data as NoticeRow[]).map(rowToAnnouncement);
  },

  async createNotice(
    noticeData: { title: string; content: string; type: AnnouncementType },
    organizationId: string
  ): Promise<Announcement> {
    const insertData = {
      organization_id: organizationId,
      title: noticeData.title,
      content: noticeData.content,
      importance: DB_TYPE_MAP[noticeData.type],
    };

    const { data, error } = await supabase
      .from('notices')
      .insert([insertData])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar aviso:', error);
      throw error;
    }

    return rowToAnnouncement(data as NoticeRow);
  },

  async updateNotice(
    id: string,
    noticeData: { title: string; content: string; type: AnnouncementType },
    organizationId: string
  ): Promise<Announcement> {
    const updateData = {
      title: noticeData.title,
      content: noticeData.content,
      importance: DB_TYPE_MAP[noticeData.type],
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('notices')
      .update(updateData)
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar aviso:', error);
      throw error;
    }

    return rowToAnnouncement(data as NoticeRow);
  },

  async deleteNotice(id: string, organizationId: string): Promise<void> {
    const { error } = await supabase
      .from('notices')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId);

    if (error) {
      console.error('Erro ao excluir aviso:', error);
      throw error;
    }
  },
};
