import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Crown,
  History,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import clsx from 'clsx';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import {
  DEFAULT_SAAS_CONFIG,
  PIX_KEY_TYPE_LABELS,
  formatBRL,
  formatWhatsAppInput,
  normalizeWhatsAppNumber,
  saasConfigService,
  type PixKeyType,
  type SaasConfig,
} from '../services/saasConfigService';
import { getGameFormatTitle } from '../utils/gameFormat';
import { formatPhoneBR } from '../utils/registration';
import type { MatchFormat } from '../types';

interface MasterRacha {
  racha_id: string;
  nome: string;
  game_format?: string | null;
  status_assinatura: string;
  trial_ends_at: string | null;
  paid_until: string | null;
  expira_em?: string | null;
  plano_tipo?: string | null;
  acesso_ativo: boolean;
  criado_em: string | null;
  owner_name?: string | null;
  owner_email?: string | null;
  owner_phone?: string | null;
  player_count?: number;
}

interface PagamentoHistorico {
  id: string;
  racha_id: string;
  dias_adicionados: number;
  valor: number | string;
  metodo: string | null;
  observacao: string | null;
  liberado_por_email: string | null;
  created_at: string;
}

type StatusClassificado = 'ativo' | 'trial' | 'expirado';
type FiltroRacha = 'todos' | 'vencendo24h' | 'trial' | 'ativos' | 'expirados';
type MasterTab = 'overview' | 'clients' | 'config';

const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const toNum = (v: number | string | null | undefined): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const getExpirationTime = (racha: MasterRacha): number | null => {
  const raw =
    racha.status_assinatura === 'ativo'
      ? racha.paid_until || racha.expira_em
      : racha.trial_ends_at || racha.expira_em;
  if (!raw) return null;
  const ms = new Date(raw).getTime();
  return Number.isNaN(ms) ? null : ms;
};

const classifyRacha = (racha: MasterRacha): StatusClassificado => {
  const now = Date.now();
  if (racha.status_assinatura === 'bloqueado' || racha.status_assinatura === 'expirado') {
    return 'expirado';
  }
  const paid = racha.paid_until ? new Date(racha.paid_until).getTime() : 0;
  const trial = racha.trial_ends_at ? new Date(racha.trial_ends_at).getTime() : 0;
  if (racha.status_assinatura === 'ativo' && paid > now) return 'ativo';
  if (racha.status_assinatura === 'trial' && trial > now) return 'trial';
  return 'expirado';
};

const getRemainingInfo = (racha: MasterRacha, status: StatusClassificado) => {
  if (status === 'expirado') {
    const isBlocked = racha.status_assinatura === 'bloqueado';
    return {
      text: isBlocked ? 'Bloqueado' : 'Expirado',
      isUnder24h: false,
      days: 0,
    };
  }
  const exp = getExpirationTime(racha);
  if (!exp) {
    return {
      text: status === 'ativo' ? 'Plano Pro' : 'Trial ativo',
      isUnder24h: false,
      days: 99,
    };
  }
  const diffMs = exp - Date.now();
  if (diffMs <= 0) {
    return { text: 'Expirado', isUnder24h: false, days: 0 };
  }
  const hours = Math.ceil(diffMs / 3_600_000);
  if (hours <= 24) {
    const prefix = status === 'ativo' ? 'Plano Pro' : 'Trial';
    return {
      text: hours <= 1 ? `${prefix} (< 1h restante)` : `${prefix} (${hours}h restantes)`,
      isUnder24h: true,
      days: 1,
    };
  }
  const days = Math.ceil(diffMs / 86_400_000);
  if (status === 'ativo') {
    return {
      text: `Plano Pro (${days} ${days === 1 ? 'dia' : 'dias'})`,
      isUnder24h: false,
      days,
    };
  }
  return {
    text: `Trial (${days} ${days === 1 ? 'dia restante' : 'dias restantes'})`,
    isUnder24h: false,
    days,
  };
};

const formatDisplayPhone = (raw?: string | null): string => {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  return formatPhoneBR(local);
};

const formatDateTimeBR = (value: string | null | undefined) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const MasterPanel: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<MasterTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [rachas, setRachas] = useState<MasterRacha[]>([]);
  const [pagamentos, setPagamentos] = useState<PagamentoHistorico[]>([]);
  const [config, setConfig] = useState<SaasConfig>(DEFAULT_SAAS_CONFIG);

  // Formulário de Configurações PIX & Plano
  const [chavePix, setChavePix] = useState(DEFAULT_SAAS_CONFIG.chave_pix);
  const [tipoChavePix, setTipoChavePix] = useState<PixKeyType>(DEFAULT_SAAS_CONFIG.tipo_chave_pix);
  const [nomeRecebedor, setNomeRecebedor] = useState(DEFAULT_SAAS_CONFIG.nome_recebedor);
  const [whatsappSuporte, setWhatsappSuporte] = useState('');
  const [valorMensal, setValorMensal] = useState(String(DEFAULT_SAAS_CONFIG.valor_mensal));
  const [diasTrial, setDiasTrial] = useState(String(DEFAULT_SAAS_CONFIG.dias_trial));
  const [savingConfig, setSavingConfig] = useState(false);

  // Filtros e estados de ação
  const [search, setSearch] = useState('');
  const [filtro, setFiltro] = useState<FiltroRacha>('todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const carregarDados = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const [cfg, pagRes, v2Res] = await Promise.all([
        saasConfigService.getConfig(),
        supabase.from('assinatura_pagamentos').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.rpc('super_admin_listar_rachas_v2'),
      ]);

      setConfig(cfg);
      setChavePix(cfg.chave_pix);
      setTipoChavePix(cfg.tipo_chave_pix);
      setNomeRecebedor(cfg.nome_recebedor || '');
      setWhatsappSuporte(formatWhatsAppInput(cfg.whatsapp_suporte));
      setValorMensal(cfg.valor_mensal.toFixed(2));
      setDiasTrial(String(cfg.dias_trial));

      if (!pagRes.error && Array.isArray(pagRes.data)) {
        setPagamentos(pagRes.data as PagamentoHistorico[]);
      }

      if (!v2Res.error && Array.isArray(v2Res.data)) {
        setRachas(v2Res.data as MasterRacha[]);
      } else {
        // Fallback automático caso a migration 44 ainda não tenha sido executada no Supabase
        const v1Res = await supabase.rpc('super_admin_listar_rachas');
        if (v1Res.error) throw v1Res.error;
        const baseList = (v1Res.data as MasterRacha[]) ?? [];

        // Enriquecer com proprietário, modalidade e quantidade de jogadores
        const ids = baseList.map((r) => r.racha_id);
        const ownerByOrg: Record<string, { name?: string }> = {};
        const formatByOrg: Record<string, string> = {};
        const playersByOrg: Record<string, number> = {};

        if (ids.length > 0) {
          const [orgsRes, membersRes, playersRes] = await Promise.all([
            supabase.from('organizations').select('id,game_format').in('id', ids),
            supabase.from('organization_members').select('organization_id,user_id,role').in('organization_id', ids).eq('role', 'proprietario'),
            supabase.from('players').select('organization_id').in('organization_id', ids),
          ]);

          if (!orgsRes.error && Array.isArray(orgsRes.data)) {
            (orgsRes.data as { id: string; game_format?: string }[]).forEach((o) => {
              if (o.game_format) formatByOrg[o.id] = o.game_format;
            });
          }

          if (!playersRes.error && Array.isArray(playersRes.data)) {
            (playersRes.data as { organization_id: string }[]).forEach((p) => {
              playersByOrg[p.organization_id] = (playersByOrg[p.organization_id] || 0) + 1;
            });
          }

          if (!membersRes.error && Array.isArray(membersRes.data)) {
            const owners = membersRes.data as { organization_id: string; user_id: string }[];
            const userIds = Array.from(new Set(owners.map((o) => o.user_id).filter(Boolean)));
            const profMap: Record<string, string> = {};
            if (userIds.length > 0) {
              const { data: profs } = await supabase.from('profiles').select('id,full_name').in('id', userIds);
              if (Array.isArray(profs)) {
                (profs as { id: string; full_name: string | null }[]).forEach((p) => {
                  if (p.full_name) profMap[p.id] = p.full_name;
                });
              }
            }
            owners.forEach((o) => {
              ownerByOrg[o.organization_id] = { name: profMap[o.user_id] };
            });
          }
        }

        setRachas(
          baseList.map((r) => ({
            ...r,
            game_format: formatByOrg[r.racha_id] || 'Fut7',
            owner_name: ownerByOrg[r.racha_id]?.name || null,
            player_count: playersByOrg[r.racha_id] || 0,
          }))
        );
      }
    } catch (err: any) {
      console.error('[MASTER PANEL] Erro ao carregar:', err);
      setError(err?.message || 'Erro ao carregar dados do Painel Master.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  useEffect(() => {
    if (!success) return;
    const t = window.setTimeout(() => setSuccess(null), 4000);
    return () => window.clearTimeout(t);
  }, [success]);

  useEffect(() => {
    if (!copiedPix) return;
    const t = window.setTimeout(() => setCopiedPix(false), 2200);
    return () => window.clearTimeout(t);
  }, [copiedPix]);

  // Ações sobre os Rachas
  const handleAtivarPro = async (racha: MasterRacha) => {
    const ok = window.confirm(
      `Ativar Plano Pro (+30 dias) para "${racha.nome}" no valor de ${formatBRL(config.valor_mensal)}?`
    );
    if (!ok) return;
    setActionId(racha.racha_id);
    setError(null);
    setSuccess(null);
    try {
      const { error: rpcError } = await supabase.rpc('super_admin_liberar_racha', {
        p_racha_id: racha.racha_id,
        p_dias: 30,
        p_valor: config.valor_mensal,
        p_observacao: 'Ativação Pro +30 dias via Painel Master',
      });
      if (rpcError) throw rpcError;
      setSuccess(`${racha.nome}: Plano Pro ativado (+30 dias).`);
      await carregarDados();
    } catch (err: any) {
      setError(err?.message || 'Erro ao ativar Plano Pro.');
    } finally {
      setActionId(null);
    }
  };

  const handleBloquear = async (racha: MasterRacha) => {
    const ok = window.confirm(`Bloquear o acesso de "${racha.nome}" imediatamente?`);
    if (!ok) return;
    setActionId(racha.racha_id);
    setError(null);
    setSuccess(null);
    try {
      const { error: rpcError } = await supabase.rpc('super_admin_bloquear_racha', {
        p_racha_id: racha.racha_id,
      });
      if (rpcError) {
        // Fallback direto na tabela organizations
        const nowIso = new Date().toISOString();
        const { error: upErr } = await supabase
          .from('organizations')
          .update({ status_assinatura: 'bloqueado', paid_until: nowIso, trial_ends_at: nowIso })
          .eq('id', racha.racha_id);
        if (upErr) throw upErr;
      }
      setSuccess(`${racha.nome}: acesso bloqueado imediatamente.`);
      await carregarDados();
    } catch (err: any) {
      setError(err?.message || 'Erro ao bloquear racha.');
    } finally {
      setActionId(null);
    }
  };

  const handleMaisSeteDias = async (racha: MasterRacha) => {
    const ok = window.confirm(`Adicionar +7 dias de cortesia/trial para "${racha.nome}"?`);
    if (!ok) return;
    setActionId(racha.racha_id);
    setError(null);
    setSuccess(null);
    try {
      const { error: rpcError } = await supabase.rpc('super_admin_estender_trial', {
        p_racha_id: racha.racha_id,
        p_dias: 7,
        p_observacao: 'Cortesia +7 dias via Painel Master',
      });
      if (rpcError) {
        // Fallback caso migration 44 ainda não tenha sido aplicada
        const { error: fallbackErr } = await supabase.rpc('super_admin_liberar_racha', {
          p_racha_id: racha.racha_id,
          p_dias: 7,
          p_valor: 0,
          p_observacao: 'Cortesia +7 dias via Painel Master',
        });
        if (fallbackErr) throw fallbackErr;
      }
      setSuccess(`${racha.nome}: +7 dias extras adicionados.`);
      await carregarDados();
    } catch (err: any) {
      setError(err?.message || 'Erro ao adicionar +7 dias.');
    } finally {
      setActionId(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setError(null);
    setSuccess(null);

    const parsedValor = Number(valorMensal.replace(',', '.'));
    const parsedDias = Number(diasTrial);

    const res = await saasConfigService.saveConfig(
      {
        chave_pix: chavePix,
        tipo_chave_pix: tipoChavePix,
        nome_recebedor: nomeRecebedor,
        whatsapp_suporte: whatsappSuporte,
        valor_mensal: parsedValor,
        dias_trial: parsedDias,
      },
      user?.email
    );

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setConfig(res.data);
      setNomeRecebedor(res.data.nome_recebedor || '');
      setWhatsappSuporte(formatWhatsAppInput(res.data.whatsapp_suporte));
      setValorMensal(res.data.valor_mensal.toFixed(2));
      setDiasTrial(String(res.data.dias_trial));
      setSuccess('Configurações salvas com sucesso!');
    }
    setSavingConfig(false);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    const ok = window.confirm('Deseja sair do Painel Master?');
    if (!ok) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const handleCopyPix = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(config.chave_pix);
      }
      setCopiedPix(true);
    } catch {
      setError('Não foi possível copiar a chave PIX.');
    }
  };

  // Classificações e Métricas
  const rachaInfoMap = useMemo(() => {
    const map = new Map<string, { status: StatusClassificado; remaining: ReturnType<typeof getRemainingInfo> }>();
    rachas.forEach((r) => {
      const status = classifyRacha(r);
      const remaining = getRemainingInfo(r, status);
      map.set(r.racha_id, { status, remaining });
    });
    return map;
  }, [rachas]);

  const kpis = useMemo(() => {
    let ativos = 0;
    let trial = 0;
    let expirados = 0;
    let vencendo24h = 0;

    rachas.forEach((r) => {
      const info = rachaInfoMap.get(r.racha_id);
      if (!info) return;
      if (info.status === 'ativo') ativos += 1;
      else if (info.status === 'trial') trial += 1;
      else expirados += 1;
      if (info.remaining.isUnder24h) vencendo24h += 1;
    });

    const total = rachas.length;
    const mrr = ativos * config.valor_mensal;
    const conversionPct = total > 0 ? Math.round((ativos / total) * 100) : 0;

    const cutoff30d = Date.now() - 30 * 86_400_000;
    const recebido30d = pagamentos
      .filter((p) => new Date(p.created_at).getTime() >= cutoff30d)
      .reduce((acc, p) => acc + toNum(p.valor), 0);

    return { total, ativos, trial, expirados, vencendo24h, mrr, conversionPct, recebido30d };
  }, [rachas, rachaInfoMap, config.valor_mensal, pagamentos]);

  // Gráfico "Crescimento da Base" (Seg a Dom — últimos 7 dias)
  const weeklyChart = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: { key: string; label: string; trials: number; pros: number }[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today.getTime() - offset * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      days.push({ key, label: WEEKDAYS_PT[d.getDay()], trials: 0, pros: 0 });
    }

    const dayMap = new Map(days.map((d) => [d.key, d]));

    rachas.forEach((r) => {
      if (!r.criado_em) return;
      const key = new Date(r.criado_em).toISOString().slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) bucket.trials += 1;
    });

    pagamentos.forEach((p) => {
      if (toNum(p.valor) <= 0) return;
      const key = new Date(p.created_at).toISOString().slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) bucket.pros += 1;
    });

    const maxVal = Math.max(1, ...days.map((d) => Math.max(d.trials, d.pros)));
    return { days, maxVal };
  }, [rachas, pagamentos]);

  const rachasFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rachas.filter((r) => {
      const info = rachaInfoMap.get(r.racha_id);
      if (!info) return false;

      const matchQuery =
        !q ||
        r.nome.toLowerCase().includes(q) ||
        (r.owner_name || '').toLowerCase().includes(q) ||
        (r.owner_email || '').toLowerCase().includes(q);

      if (!matchQuery) return false;

      if (filtro === 'todos') return true;
      if (filtro === 'vencendo24h') return info.remaining.isUnder24h;
      if (filtro === 'trial') return info.status === 'trial';
      if (filtro === 'ativos') return info.status === 'ativo';
      return info.status === 'expirado';
    });
  }, [rachas, search, filtro, rachaInfoMap]);

  const rachaNomeById = useMemo(
    () => new Map(rachas.map((r) => [r.racha_id, r.nome])),
    [rachas]
  );

  const buildClientWhatsAppUrl = (racha: MasterRacha, status: StatusClassificado) => {
    const phone = normalizeWhatsAppNumber(racha.owner_phone);
    const adminName = racha.owner_name || 'Organizador';
    const msg =
      status === 'expirado'
        ? `Olá ${adminName}! Tudo bem? Vi que o acesso do racha *${racha.nome}* no FutCRM expirou. Para liberar o Plano Pro (${formatBRL(config.valor_mensal)}/mês), é só enviar o PIX para a chave: ${config.chave_pix}. Qualquer dúvida estou por aqui!`
        : `Olá ${adminName}! Tudo bem? Passando para saber como está a experiência do racha *${racha.nome}* no FutCRM e te ajudar no que precisar!`;
    if (phone) {
      return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    }
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="min-h-dvh w-full bg-[#030508] text-white font-sans pb-10">
      {/* Cabeçalho Fino e Fixo */}
      <header className="sticky top-0 z-30 h-14 w-full bg-[#070A10]/95 backdrop-blur-xl border-b border-white/[0.08] px-3 sm:px-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Abrir menu"
          className="h-9 w-9 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-slate-200 hover:bg-white/10 transition cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <Crown className="w-4 h-4 text-[#FFB800]" strokeWidth={2.4} />
          <span className="text-sm font-black uppercase tracking-wider text-white">
            PAINEL MASTER
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00F57A]/10 border border-[#00F57A]/30 text-[9px] font-black uppercase tracking-wider text-[#00F57A]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00F57A] animate-pulse" />
            ONLINE
          </span>
        </div>

        <button
          type="button"
          onClick={carregarDados}
          disabled={refreshing}
          aria-label="Atualizar dados"
          className="h-9 w-9 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-slate-200 hover:bg-white/10 transition disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={clsx('w-4 h-4', refreshing && 'animate-spin text-[#00F57A]')} />
        </button>
      </header>

      {/* Menu Hambúrguer Lateral (Drawer) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[#080C14] border-r border-white/10 flex flex-col justify-between p-4 shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-[#FFB800]/15 border border-[#FFB800]/30 flex items-center justify-center text-[#FFB800]">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-black uppercase tracking-wider text-white">
                      PAINEL MASTER
                    </div>
                    <div className="text-[10px] text-slate-400 truncate max-w-[160px]">
                      {user?.email || 'Super Admin'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="mt-4 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('overview');
                    setDrawerOpen(false);
                  }}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold transition cursor-pointer text-left',
                    activeTab === 'overview'
                      ? 'bg-[#00F57A]/15 border border-[#00F57A]/40 text-[#00F57A]'
                      : 'text-slate-300 hover:bg-white/5 border border-transparent'
                  )}
                >
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  <span>📊 Visão Geral</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('clients');
                    setDrawerOpen(false);
                  }}
                  className={clsx(
                    'w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition cursor-pointer text-left',
                    activeTab === 'clients'
                      ? 'bg-[#00F57A]/15 border border-[#00F57A]/40 text-[#00F57A]'
                      : 'text-slate-300 hover:bg-white/5 border border-transparent'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Users className="w-4 h-4 shrink-0" />
                    <span>⚽ Rachas &amp; Clientes</span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/10 text-slate-200 font-black">
                    {kpis.total}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('config');
                    setDrawerOpen(false);
                  }}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold transition cursor-pointer text-left',
                    activeTab === 'config'
                      ? 'bg-[#FFB800]/15 border border-[#FFB800]/40 text-[#FFB800]'
                      : 'text-slate-300 hover:bg-white/5 border border-transparent'
                  )}
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>💳 Configurações PIX &amp; Plano</span>
                </button>
              </nav>
            </div>

            {/* Rodapé fixo do menu */}
            <div className="pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 font-bold text-xs uppercase tracking-wider transition cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                <span>{signingOut ? 'Saindo...' : 'Sair do Painel Master'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Toast flutuante de confirmação no topo */}
      {success && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#071F14]/95 border border-[#00F57A]/60 text-[#00F57A] text-xs font-extrabold shadow-[0_10px_30px_rgba(0,245,122,0.22)] backdrop-blur-md"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="flex-1">{success}</span>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="max-w-3xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {/* Alerta de Erro */}
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError(null)} className="text-red-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Atalhos rápidos de aba no mobile */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#0B0F17] p-1 rounded-xl border border-white/[0.08]">
          {[
            { id: 'overview' as MasterTab, label: 'Visão Geral' },
            { id: 'clients' as MasterTab, label: `Rachas (${kpis.total})` },
            { id: 'config' as MasterTab, label: 'PIX & Plano' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={clsx(
                'py-2 px-2 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition cursor-pointer',
                activeTab === item.id
                  ? 'bg-[#00F57A] text-black shadow-[0_0_12px_rgba(0,245,122,0.25)]'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin text-[#00F57A]" />
            <span className="text-xs font-semibold">Carregando Painel Master...</span>
          </div>
        ) : activeTab === 'overview' ? (
          <div className="space-y-4">
            {/* Card Destaque Superior: MRR + Recebido 30d + Conversão */}
            <section className="rounded-2xl bg-gradient-to-br from-[#0E1622] via-[#0A1019] to-[#06090F] border border-[#00F57A]/35 p-4 shadow-[0_0_24px_rgba(0,245,122,0.08)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-[#00F57A]" />
                    Receita Estimada (MRR)
                  </span>
                  <div className="text-3xl sm:text-4xl font-black text-[#00F57A] tracking-tight mt-1 drop-shadow-[0_0_14px_rgba(0,245,122,0.28)]">
                    {formatBRL(kpis.mrr)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#FFB800]/10 border border-[#FFB800]/30 text-[#FFB800] text-[10px] font-black uppercase">
                  {kpis.conversionPct}% Conversão
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-white/[0.07]">
                <div className="bg-white/[0.03] rounded-xl p-2.5 border border-white/[0.06]">
                  <span className="text-[10px] text-slate-400 font-semibold block">Recebido (últimos 30 dias)</span>
                  <span className="text-sm sm:text-base font-black text-white mt-0.5 block">
                    {formatBRL(kpis.recebido30d)}
                  </span>
                </div>
                <div className="bg-white/[0.03] rounded-xl p-2.5 border border-white/[0.06]">
                  <span className="text-[10px] text-slate-400 font-semibold block">Ticket Plano Pro</span>
                  <span className="text-sm sm:text-base font-black text-[#FFB800] mt-0.5 block">
                    {formatBRL(config.valor_mensal)}/mês
                  </span>
                </div>
              </div>
            </section>

            {/* Grid 2x2 Compacto */}
            <section className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-[#0B0F17] border border-white/[0.08] p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Total de Rachas
                </span>
                <span className="text-2xl font-black text-white mt-1 block">{kpis.total}</span>
              </div>

              <div className="rounded-2xl bg-[#0B0F17] border border-[#00F57A]/30 p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#00F57A] block">
                  Ativos (Pagos)
                </span>
                <span className="text-2xl font-black text-[#00F57A] mt-1 block">{kpis.ativos}</span>
              </div>

              <div className="rounded-2xl bg-[#0B0F17] border border-[#FFB800]/30 p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFB800] block">
                  Em Trial
                </span>
                <span className="text-2xl font-black text-[#FFB800] mt-1 block">{kpis.trial}</span>
              </div>

              <div className="rounded-2xl bg-[#0B0F17] border border-red-500/30 p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 block">
                  Expirados / Bloqueados
                </span>
                <span className="text-2xl font-black text-red-400 mt-1 block">{kpis.expirados}</span>
              </div>
            </section>

            {/* Gráfico "Crescimento da Base" (Seg a Dom) */}
            <section className="rounded-2xl bg-[#0B0F17] border border-white/[0.08] p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-wider text-white">
                    Crescimento da Base (Últimos 7 dias)
                  </h2>
                  <p className="text-[10px] text-slate-400">
                    Comparativo diário de novos cadastros e ativações pagas
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-bold">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#00F57A]" />
                    Novos Trials
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#FFB800]" />
                    Ativações Pro (Pagos)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4 pb-1 px-1 border-b border-white/[0.07]">
                {weeklyChart.days.map((day) => {
                  const trialHeight = day.trials > 0 ? Math.max(12, Math.round((day.trials / weeklyChart.maxVal) * 100)) : 4;
                  const proHeight = day.pros > 0 ? Math.max(12, Math.round((day.pros / weeklyChart.maxVal) * 100)) : 4;
                  return (
                    <div key={day.key} className="flex flex-col items-center h-full justify-end gap-1.5">
                      <div className="w-full flex items-end justify-center gap-1 h-full">
                        <div className="flex flex-col items-center justify-end h-full w-3 sm:w-4">
                          {day.trials > 0 && (
                            <span className="text-[9px] font-bold text-[#00F57A] mb-0.5">{day.trials}</span>
                          )}
                          <div
                            style={{ height: `${trialHeight}%` }}
                            className={clsx(
                              'w-full rounded-t-md transition-all',
                              day.trials > 0 ? 'bg-[#00F57A] shadow-[0_0_8px_rgba(0,245,122,0.35)]' : 'bg-white/10'
                            )}
                          />
                        </div>
                        <div className="flex flex-col items-center justify-end h-full w-3 sm:w-4">
                          {day.pros > 0 && (
                            <span className="text-[9px] font-bold text-[#FFB800] mb-0.5">{day.pros}</span>
                          )}
                          <div
                            style={{ height: `${proHeight}%` }}
                            className={clsx(
                              'w-full rounded-t-md transition-all',
                              day.pros > 0 ? 'bg-[#FFB800] shadow-[0_0_8px_rgba(255,184,0,0.35)]' : 'bg-white/10'
                            )}
                          />
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : activeTab === 'clients' ? (
          <div className="space-y-3.5">
            {/* 1. Campo de busca superior */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar racha, admin ou e-mail..."
                className="w-full h-11 rounded-xl bg-[#0B0F17] border border-white/[0.08] pl-10 pr-4 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#00F57A] transition"
              />
            </div>

            {/* Grid de 5 Cards de Filtro (1 Largo + 4 Retangulares 2x2) */}
            <div className="space-y-2.5">
              {/* Card 1: Todos os Rachas (Largura Total) */}
              <button
                type="button"
                onClick={() => setFiltro('todos')}
                className={clsx(
                  'w-full h-11 rounded-xl px-4 flex items-center justify-between border transition cursor-pointer',
                  filtro === 'todos'
                    ? 'bg-emerald-500/10 border-[#00F57A] shadow-[0_0_14px_rgba(0,245,122,0.14)]'
                    : 'bg-[#0B0F17] border-white/[0.08] hover:border-white/20'
                )}
              >
                <span className={clsx('text-xs sm:text-sm font-bold', filtro === 'todos' ? 'text-white' : 'text-slate-300')}>
                  Todos os Rachas
                </span>
                <span
                  className={clsx(
                    'min-w-[26px] h-6 px-2 rounded-full text-xs font-black flex items-center justify-center',
                    filtro === 'todos'
                      ? 'bg-[#00F57A] text-black'
                      : 'bg-white/10 text-slate-200'
                  )}
                >
                  {kpis.total}
                </span>
              </button>

              {/* Grid 2x2: 4 Cards Retangulares */}
              <div className="grid grid-cols-2 gap-2.5 w-full">
                {/* Card 2: Vencendo < 24h */}
                <button
                  type="button"
                  onClick={() => setFiltro('vencendo24h')}
                  className={clsx(
                    'h-11 rounded-xl px-3 flex items-center justify-between gap-2 border transition cursor-pointer',
                    filtro === 'vencendo24h'
                      ? 'bg-amber-500/10 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.14)]'
                      : 'bg-[#0B0F17] border-white/[0.08] hover:border-white/20'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-slate-200 truncate">
                      Vencendo &lt; 24h
                    </span>
                  </span>
                  <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[10px] font-black flex items-center justify-center shrink-0">
                    {kpis.vencendo24h}
                  </span>
                </button>

                {/* Card 3: Teste 7 Dias */}
                <button
                  type="button"
                  onClick={() => setFiltro('trial')}
                  className={clsx(
                    'h-11 rounded-xl px-3 flex items-center justify-between gap-2 border transition cursor-pointer',
                    filtro === 'trial'
                      ? 'bg-cyan-500/10 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.14)]'
                      : 'bg-[#0B0F17] border-white/[0.08] hover:border-white/20'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-slate-200 truncate">
                      Teste {config.dias_trial} Dias
                    </span>
                  </span>
                  <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[10px] font-black flex items-center justify-center shrink-0">
                    {kpis.trial}
                  </span>
                </button>

                {/* Card 4: Ativos (Pro) */}
                <button
                  type="button"
                  onClick={() => setFiltro('ativos')}
                  className={clsx(
                    'h-11 rounded-xl px-3 flex items-center justify-between gap-2 border transition cursor-pointer',
                    filtro === 'ativos'
                      ? 'bg-emerald-500/10 border-[#00F57A] shadow-[0_0_12px_rgba(0,245,122,0.14)]'
                      : 'bg-[#0B0F17] border-white/[0.08] hover:border-white/20'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-[#00F57A] shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-slate-200 truncate">
                      Ativos (Pro)
                    </span>
                  </span>
                  <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-[#00F57A]/15 border border-[#00F57A]/35 text-[#00F57A] text-[10px] font-black flex items-center justify-center shrink-0">
                    {kpis.ativos}
                  </span>
                </button>

                {/* Card 5: Expirados */}
                <button
                  type="button"
                  onClick={() => setFiltro('expirados')}
                  className={clsx(
                    'h-11 rounded-xl px-3 flex items-center justify-between gap-2 border transition cursor-pointer',
                    filtro === 'expirados'
                      ? 'bg-red-500/10 border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.14)]'
                      : 'bg-[#0B0F17] border-white/[0.08] hover:border-white/20'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-slate-200 truncate">
                      Expirados
                    </span>
                  </span>
                  <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-red-500/15 border border-red-500/35 text-red-400 text-[10px] font-black flex items-center justify-center shrink-0">
                    {kpis.expirados}
                  </span>
                </button>
              </div>
            </div>

            {/* 2. Cabeçalho da Lista */}
            <div className="pt-1 px-0.5">
              <h2 className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                ÚLTIMOS RACHAS
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Mostrando {rachasFiltrados.length}
              </p>
            </div>

            {/* 3. Lista de Cards de Rachas (2 Colunas Internas) */}
            {rachasFiltrados.length === 0 ? (
              <div className="rounded-2xl bg-[#0B0F17] border border-white/[0.08] p-8 text-center">
                <p className="text-sm font-bold text-white">Nenhum racha encontrado</p>
                <p className="text-xs text-slate-400 mt-1">Tente outro filtro ou termo de busca.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {rachasFiltrados.map((racha) => {
                  const info = rachaInfoMap.get(racha.racha_id)!;
                  const isBusy = actionId === racha.racha_id;
                  const formatLabel = getGameFormatTitle((racha.game_format as MatchFormat) || 'Fut7');
                  const formattedPhone = formatDisplayPhone(racha.owner_phone);

                  return (
                    <article
                      key={racha.racha_id}
                      className="bg-[#0B0F17] border border-white/[0.08] rounded-2xl p-3.5 flex items-center justify-between gap-3"
                    >
                      {/* Coluna Esquerda: Dados do Cliente */}
                      <div className="min-w-0 flex-1 flex flex-col gap-1">
                        <h3 className="text-base font-bold text-white leading-tight truncate">
                          {racha.nome}
                        </h3>

                        <p className="text-xs text-slate-400 truncate">
                          Admin: <span className="text-slate-200 font-medium">{racha.owner_name || 'Não informado'}</span>
                        </p>

                        <p className="text-xs text-slate-400">
                          {formatLabel} • {racha.player_count ?? 0} jog.
                        </p>

                        {/* Badge pílula de dias restantes */}
                        <div className="pt-1">
                          <span
                            className={clsx(
                              'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border',
                              info.remaining.isUnder24h
                                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300 animate-pulse'
                                : info.status === 'ativo'
                                  ? 'bg-[#FFB800]/10 border-[#FFB800]/35 text-[#FFB800]'
                                  : info.status === 'trial'
                                    ? 'bg-emerald-500/10 border-[#00F57A]/35 text-[#00F57A]'
                                    : 'bg-red-500/10 border-red-500/35 text-red-400'
                            )}
                          >
                            {info.remaining.isUnder24h ? (
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                            ) : (
                              <Clock className="w-3 h-3 shrink-0" />
                            )}
                            <span>{info.remaining.text}</span>
                          </span>
                        </div>

                        {/* Botão compacto Chamar Admin no WhatsApp */}
                        <a
                          href={buildClientWhatsAppUrl(racha, info.status)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1.5 w-fit max-w-full px-2.5 py-1 rounded-lg bg-[#00F57A]/10 border border-[#00F57A]/25 text-[#00F57A] hover:bg-[#00F57A]/20 text-[10px] font-bold transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {formattedPhone ? `Chamar Admin • ${formattedPhone}` : 'Chamar Admin'}
                          </span>
                        </a>
                      </div>

                      {/* Coluna Direita: 3 Botões Empilhados na Ordem Exata */}
                      <div className="w-[106px] sm:w-[118px] shrink-0 flex flex-col justify-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAtivarPro(racha)}
                          className="w-full py-2 px-2 rounded-xl bg-[#00F57A] text-black font-extrabold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-[0_0_12px_rgba(0,245,122,0.25)] hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
                        >
                          <Zap className="w-3 h-3 shrink-0" strokeWidth={2.6} />
                          <span>ATIVAR PRO</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleBloquear(racha)}
                          className="w-full py-2 px-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 hover:bg-red-500/20 active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
                        >
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>BLOQUEAR</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMaisSeteDias(racha)}
                          className="w-full py-2 px-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-slate-300 font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 hover:bg-white/[0.08] active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
                        >
                          <Plus className="w-3 h-3 shrink-0" strokeWidth={2.5} />
                          <span>7 DIAS</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ABA: CONFIGURAÇÕES PIX & PLANO + HISTÓRICO */
          <div className="space-y-4">
            <form
              onSubmit={handleSaveConfig}
              className="rounded-2xl bg-[#0B0F17] border border-[#FFB800]/30 p-4 space-y-3.5"
            >
              {/* Cabeçalho compacto em uma linha + botão pílula fina Copiar PIX */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.07]">
                <div className="flex items-center gap-2 min-w-0">
                  <CreditCard className="w-4 h-4 text-[#FFB800] shrink-0" />
                  <h2 className="text-xs font-black uppercase tracking-wider text-white truncate">
                    CONFIGURAÇÕES PIX &amp; PLANO
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-bold text-slate-200 hover:bg-white/10 hover:text-white transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedPix ? <Check className="w-3.5 h-3.5 text-[#00F57A]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPix ? 'Copiada!' : 'Copiar PIX'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Tipo da Chave PIX
                  </label>
                  <select
                    value={tipoChavePix}
                    onChange={(e) => setTipoChavePix(e.target.value as PixKeyType)}
                    className="w-full h-10 rounded-xl bg-[#070A10] border border-white/10 px-3 text-xs text-white outline-none focus:border-[#FFB800]"
                  >
                    {(Object.keys(PIX_KEY_TYPE_LABELS) as PixKeyType[]).map((k) => (
                      <option key={k} value={k}>
                        {PIX_KEY_TYPE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Chave PIX
                  </label>
                  <input
                    type="text"
                    required
                    value={chavePix}
                    onChange={(e) => setChavePix(e.target.value)}
                    placeholder="sua@chavepix.com"
                    className="w-full h-10 rounded-xl bg-[#070A10] border border-white/10 px-3 text-xs text-white outline-none focus:border-[#FFB800]"
                  />
                </div>
              </div>

              {/* Novo campo: Nome do Recebedor / Titular */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Nome do Recebedor / Titular
                </label>
                <input
                  type="text"
                  value={nomeRecebedor}
                  onChange={(e) => setNomeRecebedor(e.target.value)}
                  placeholder="Nome completo ou da empresa"
                  className="w-full h-10 rounded-xl bg-[#070A10] border border-white/10 px-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#FFB800]"
                />
              </div>

              {/* WhatsApp Suporte com máscara brasileira + botão Testar Link */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  WhatsApp Suporte
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="tel"
                    required
                    value={whatsappSuporte}
                    onChange={(e) => setWhatsappSuporte(formatPhoneBR(e.target.value))}
                    placeholder="(82) 99999-9999"
                    className="min-w-0 flex-1 h-10 rounded-xl bg-[#070A10] border border-white/10 px-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#00F57A]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const normalized = normalizeWhatsAppNumber(whatsappSuporte);
                      if (normalized.length < 12) {
                        setError('Digite um número de WhatsApp válido com DDD para testar o link.');
                        return;
                      }
                      const testMsg = 'Olá! Testando o link de suporte do FutCRM.';
                      window.open(
                        `https://wa.me/${normalized}?text=${encodeURIComponent(testMsg)}`,
                        '_blank',
                        'noopener,noreferrer'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#00F57A]/10 border border-[#00F57A]/35 text-[#00F57A] hover:bg-[#00F57A]/20 text-[11px] font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Testar Link</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Valor Mensal (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={valorMensal}
                    onChange={(e) => setValorMensal(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#070A10] border border-white/10 px-3 text-xs text-white outline-none focus:border-[#FFB800]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Dias de Trial Grátis
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    required
                    value={diasTrial}
                    onChange={(e) => setDiasTrial(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#070A10] border border-white/10 px-3 text-xs text-white outline-none focus:border-[#FFB800]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="w-full h-11 rounded-xl bg-[#00F57A] text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_16px_rgba(0,245,122,0.25)] hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingConfig ? 'Salvando...' : 'Salvar Configurações'}</span>
              </button>
            </form>

            {/* Histórico de Liberações */}
            <section className="rounded-2xl bg-[#0B0F17] border border-white/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-[#00F57A]" />
                  Histórico de Liberações ({pagamentos.length})
                </h3>
              </div>

              {pagamentos.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  Nenhuma liberação registrada ainda.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {pagamentos.slice(0, 30).map((pag) => (
                    <div
                      key={pag.id}
                      className="rounded-xl bg-[#070A10] border border-white/[0.06] p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">
                          {rachaNomeById.get(pag.racha_id) || 'Racha'}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          +{pag.dias_adicionados} dias • {pag.observacao || 'Liberação manual'}
                        </p>
                        <p className="text-[9px] text-slate-500 mt-0.5">
                          {formatDateTimeBR(pag.created_at)}
                        </p>
                      </div>
                      <span
                        className={clsx(
                          'shrink-0 font-black text-xs px-2 py-1 rounded-lg',
                          toNum(pag.valor) > 0
                            ? 'bg-[#00F57A]/10 text-[#00F57A] border border-[#00F57A]/25'
                            : 'bg-[#FFB800]/10 text-[#FFB800] border border-[#FFB800]/25'
                        )}
                      >
                        {toNum(pag.valor) > 0 ? formatBRL(toNum(pag.valor)) : 'Cortesia'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default MasterPanel;
