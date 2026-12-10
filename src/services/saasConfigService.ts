import { supabase } from '../lib/supabase';
import { PLAN_CONFIG } from '../config/planConfig';
import { formatPhoneBR } from '../utils/registration';

export type PixKeyType = 'email' | 'cpf' | 'cnpj' | 'telefone' | 'aleatoria';

export interface SaasConfig {
  id: number;
  chave_pix: string;
  tipo_chave_pix: PixKeyType;
  nome_recebedor: string;
  whatsapp_suporte: string;
  valor_mensal: number;
  dias_trial: number;
  updated_at?: string;
  updated_by?: string | null;
}

export const DEFAULT_SAAS_CONFIG: SaasConfig = {
  id: 1,
  chave_pix: 'ricardofelipedeoliveirasantos1@gmail.com',
  tipo_chave_pix: 'email',
  nome_recebedor: '',
  whatsapp_suporte: '',
  valor_mensal: PLAN_CONFIG.monthlyPrice,
  dias_trial: PLAN_CONFIG.freeTrialDays,
};

export const PIX_KEY_TYPE_LABELS: Record<PixKeyType, string> = {
  email: 'E-mail',
  cpf: 'CPF',
  cnpj: 'CNPJ',
  telefone: 'Telefone',
  aleatoria: 'Chave Aleatória',
};

export const formatBRL = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const normalizeWhatsAppNumber = (raw: string | null | undefined): string => {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
};

export const formatWhatsAppInput = (raw: string | null | undefined): string => {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits || digits === '5511999999999') return '';
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  return formatPhoneBR(local);
};

export const saasConfigService = {
  async getConfig(): Promise<SaasConfig> {
    try {
      const { data, error } = await supabase
        .from('saas_config')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (error || !data) {
        return { ...DEFAULT_SAAS_CONFIG };
      }

      const rawWa = normalizeWhatsAppNumber(data.whatsapp_suporte);

      return {
        id: 1,
        chave_pix: data.chave_pix || DEFAULT_SAAS_CONFIG.chave_pix,
        tipo_chave_pix: (data.tipo_chave_pix as PixKeyType) || DEFAULT_SAAS_CONFIG.tipo_chave_pix,
        nome_recebedor: data.nome_recebedor || '',
        whatsapp_suporte: rawWa === '5511999999999' ? '' : rawWa,
        valor_mensal: Number(data.valor_mensal) >= 0 ? Number(data.valor_mensal) : DEFAULT_SAAS_CONFIG.valor_mensal,
        dias_trial: Number(data.dias_trial) > 0 ? Number(data.dias_trial) : DEFAULT_SAAS_CONFIG.dias_trial,
        updated_at: data.updated_at,
        updated_by: data.updated_by,
      };
    } catch {
      return { ...DEFAULT_SAAS_CONFIG };
    }
  },

  async saveConfig(
    updates: Pick<
      SaasConfig,
      'chave_pix' | 'tipo_chave_pix' | 'nome_recebedor' | 'whatsapp_suporte' | 'valor_mensal' | 'dias_trial'
    >,
    updatedBy?: string | null
  ): Promise<{ data?: SaasConfig; error?: string }> {
    const cleanWhatsapp = normalizeWhatsAppNumber(updates.whatsapp_suporte);
    if (!updates.chave_pix.trim()) {
      return { error: 'Informe uma Chave PIX válida.' };
    }
    if (cleanWhatsapp.length < 12) {
      return { error: 'Informe o WhatsApp de suporte com DDD (ex: (82) 99999-9999).' };
    }
    if (!Number.isFinite(updates.valor_mensal) || updates.valor_mensal < 0) {
      return { error: 'Informe um valor mensal válido.' };
    }
    if (!Number.isFinite(updates.dias_trial) || updates.dias_trial < 1) {
      return { error: 'Informe pelo menos 1 dia de teste grátis.' };
    }

    const payload = {
      id: 1,
      chave_pix: updates.chave_pix.trim(),
      tipo_chave_pix: updates.tipo_chave_pix,
      nome_recebedor: (updates.nome_recebedor || '').trim(),
      whatsapp_suporte: cleanWhatsapp,
      valor_mensal: Number(updates.valor_mensal.toFixed(2)),
      dias_trial: Math.floor(updates.dias_trial),
      updated_at: new Date().toISOString(),
      updated_by: updatedBy || null,
    };

    const { data, error } = await supabase
      .from('saas_config')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      return { error: error.message || 'Erro ao salvar configurações no Supabase.' };
    }

    return {
      data: {
        id: 1,
        chave_pix: data.chave_pix,
        tipo_chave_pix: data.tipo_chave_pix as PixKeyType,
        nome_recebedor: data.nome_recebedor || '',
        whatsapp_suporte: data.whatsapp_suporte,
        valor_mensal: Number(data.valor_mensal),
        dias_trial: Number(data.dias_trial),
        updated_at: data.updated_at,
        updated_by: data.updated_by,
      },
    };
  },
};
