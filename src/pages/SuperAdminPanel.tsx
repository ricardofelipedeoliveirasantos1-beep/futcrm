import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Crown,
  History,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { SUPER_ADMIN_EMAIL, PIX_KEY, MONTHLY_PRICE } from '../components/TrialExpiredPaywall';

interface RachaAdmin {
  racha_id: string;
  nome: string;
  status_assinatura: string;
  trial_ends_at: string | null;
  paid_until: string | null;
  acesso_ativo: boolean;
  criado_em: string | null;
}

interface Pagamento {
  id: string;
  racha_id: string;
  dias_adicionados: number;
  valor: number | string;
  metodo: string | null;
  observacao: string | null;
  liberado_por_email: string | null;
  created_at: string;
}

interface RachaMeta {
  ownerName?: string;
  playerCount: number;
}

type StatusRacha = 'ativo' | 'trial' | 'expirado';
type Filtro = 'todos' | 'ativos' | 'trial' | 'expirados';
type Tab = 'rachas' | 'pix';

const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'ativos', label: 'Ativos' },
  { id: 'trial', label: 'Em Trial' },
  { id: 'expirados', label: 'Expirados' },
];

const toNum = (v: number | string | null | undefined) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const classificar = (racha: RachaAdmin): StatusRacha => {
  const now = Date.now();
  const paid = racha.paid_until ? new Date(racha.paid_until).getTime() : 0;
  const trial = racha.trial_ends_at ? new Date(racha.trial_ends_at).getTime() : 0;
  if (racha.status_assinatura === 'ativo' && paid >= now) return 'ativo';
  if (racha.status_assinatura === 'trial' && trial >= now) return 'trial';
  return 'expirado';
};

const formatarDataHora = (value: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

const formatarData = (value: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatarMoeda = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const diasRestantes = (value: string | null) => {
  if (!value) return null;
  const ms = new Date(value).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.max(0, Math.ceil(ms / 86400000));
};

const prazoInfo = (status: StatusRacha, racha: RachaAdmin) => {
  if (status === 'trial') {
    const rest = diasRestantes(racha.trial_ends_at);
    if (rest === null) return { label: 'Trial sem data', pct: 0, tone: 'amber' as const };
    return { label: `Restam ${rest} de 7 dias de trial`, pct: Math.max(0, Math.min(100, (rest / 7) * 100)), tone: 'amber' as const };
  }
  if (status === 'ativo') {
    const rest = diasRestantes(racha.paid_until);
    if (rest === null) return { label: 'Ativo (sem vencimento)', pct: 100, tone: 'emerald' as const };
    const base = rest > 90 ? 90 : 30;
    return { label: `Vence em ${rest} dia${rest === 1 ? '' : 's'}`, pct: Math.max(0, Math.min(100, (rest / base) * 100)), tone: 'emerald' as const };
  }
  return { label: 'Acesso expirado / bloqueado', pct: 0, tone: 'rose' as const };
};

const SuperAdminPanel: React.FC = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();

  const [rachas, setRachas] = useState<RachaAdmin[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [meta, setMeta] = useState<Record<string, RachaMeta>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [tab, setTab] = useState<Tab>('rachas');
  const [actionId, setActionId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [historyRachaId, setHistoryRachaId] = useState<string | null>(null);
  const [periodoPix, setPeriodoPix] = useState<'30' | '90' | 'todos'>('todos');
  const [signingOut, setSigningOut] = useState(false);

  const isMaster = user?.email?.toLowerCase() === SUPER_ADMIN_EMAIL;
  const isAuthenticated = !!user;

  const handleSignOut = async () => {
    if (signingOut) return;
    const confirmed = window.confirm('Deseja sair da conta Super Admin?');
    if (!confirmed) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const carregar = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const [rachasRes, pagRes] = await Promise.all([
        supabase.rpc('super_admin_listar_rachas'),
        supabase.from('assinatura_pagamentos').select('*').order('created_at', { ascending: false }).limit(200),
      ]);
      if (rachasRes.error) throw rachasRes.error;
      const lista = ((rachasRes.data as RachaAdmin[]) ?? []).map((r) => ({ ...r }));
      setRachas(lista);
      if (!pagRes.error && Array.isArray(pagRes.data)) {
        setPagamentos(pagRes.data as Pagamento[]);
      } else if (pagRes.error) {
        setPagamentos([]);
      }

      const ids = lista.map((r) => r.racha_id);
      if (ids.length > 0) {
        const nextMeta: Record<string, RachaMeta> = {};
        ids.forEach((id) => { nextMeta[id] = { playerCount: 0 }; });

        const [membersRes, playersRes] = await Promise.all([
          supabase.from('organization_members').select('organization_id,user_id,role').in('organization_id', ids).eq('role', 'proprietario'),
          supabase.from('players').select('organization_id').in('organization_id', ids),
        ]);

        if (!playersRes.error && Array.isArray(playersRes.data)) {
          (playersRes.data as { organization_id: string }[]).forEach((p) => {
            if (!nextMeta[p.organization_id]) nextMeta[p.organization_id] = { playerCount: 0 };
            nextMeta[p.organization_id].playerCount += 1;
          });
        }

        if (!membersRes.error && Array.isArray(membersRes.data)) {
          const owners = membersRes.data as { organization_id: string; user_id: string }[];
          const userIds = Array.from(new Set(owners.map((o) => o.user_id).filter(Boolean)));
          let profileMap: Record<string, string> = {};
          if (userIds.length > 0) {
            const { data: profs } = await supabase.from('profiles').select('id,full_name').in('id', userIds);
            if (Array.isArray(profs)) {
              (profs as { id: string; full_name: string | null }[]).forEach((p) => { profileMap[p.id] = p.full_name || ''; });
            }
          }
          owners.forEach((o) => {
            if (!nextMeta[o.organization_id]) nextMeta[o.organization_id] = { playerCount: 0 };
            const name = profileMap[o.user_id];
            if (name) nextMeta[o.organization_id].ownerName = name;
          });
        }
        setMeta(nextMeta);
      } else {
        setMeta({});
      }

      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err?.message || 'Não foi possível carregar os dados do painel.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isMaster) {
      carregar();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isMaster, carregar]);

  useEffect(() => {
    if (!copiedId) return;
    const t = window.setTimeout(() => setCopiedId(null), 2000);
    return () => window.clearTimeout(t);
  }, [copiedId]);

  useEffect(() => {
    if (!copiedPix) return;
    const t = window.setTimeout(() => setCopiedPix(false), 2200);
    return () => window.clearTimeout(t);
  }, [copiedPix]);

  useEffect(() => {
    if (!success) return;
    const t = window.setTimeout(() => setSuccess(null), 4000);
    return () => window.clearTimeout(t);
  }, [success]);

  const copiarTexto = async (text: string, onOk: () => void) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const field = document.createElement('textarea');
        field.value = text;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        document.execCommand('copy');
        document.body.removeChild(field);
      }
      onOk();
    } catch {
      setError('Não foi possível copiar.');
    }
  };

  const liberar = async (racha: RachaAdmin, dias: number, valor: number, observacao: string) => {
    const confirmado = window.confirm(`Liberar +${dias} dias para "${racha.nome}"?`);
    if (!confirmado) return;
    setActionId(racha.racha_id);
    setError(null);
    setSuccess(null);
    try {
      const { error: rpcError } = await supabase.rpc('super_admin_liberar_racha', {
        p_racha_id: racha.racha_id,
        p_dias: dias,
        p_valor: valor,
        p_observacao: observacao,
      });
      if (rpcError) throw rpcError;
      setSuccess(`${racha.nome}: +${dias} dias liberados com sucesso.`);
      await carregar();
    } catch (err: any) {
      setError(err?.message || 'Falha ao liberar o racha.');
    } finally {
      setActionId(null);
    }
  };

  const bloquear = async (racha: RachaAdmin) => {
    const confirmado = window.confirm(`Bloquear/expirar o acesso de "${racha.nome}" agora? Esta ação revoga o acesso ativo.`);
    if (!confirmado) return;
    setActionId(racha.racha_id);
    setError(null);
    setSuccess(null);
    try {
      const nowIso = new Date().toISOString();
      const { error: upErr } = await supabase
        .from('organizations')
        .update({ status_assinatura: 'bloqueado', paid_until: nowIso, trial_ends_at: nowIso })
        .eq('id', racha.racha_id);
      if (upErr) throw upErr;
      setSuccess(`${racha.nome}: acesso bloqueado/expirado.`);
      await carregar();
    } catch (err: any) {
      setError(err?.message || 'Falha ao bloquear o racha. Verifique permissões/RLS.');
    } finally {
      setActionId(null);
    }
  };

  const statusDe = useMemo(() => new Map(rachas.map((r) => [r.racha_id, classificar(r)])), [rachas]);

  const contagens = useMemo(() => {
    let ativos = 0; let trial = 0; let expirados = 0;
    rachas.forEach((r) => {
      const s = statusDe.get(r.racha_id);
      if (s === 'ativo') ativos += 1;
      else if (s === 'trial') trial += 1;
      else expirados += 1;
    });
    return { total: rachas.length, ativos, trial, expirados };
  }, [rachas, statusDe]);

  const filtrados = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rachas.filter((racha) => {
      const owner = meta[racha.racha_id]?.ownerName?.toLowerCase() || '';
      const matchSearch = !term || racha.nome.toLowerCase().includes(term) || racha.racha_id.toLowerCase().includes(term) || owner.includes(term);
      const status = statusDe.get(racha.racha_id);
      const matchFilter =
        filtro === 'todos' ||
        (filtro === 'ativos' && status === 'ativo') ||
        (filtro === 'trial' && status === 'trial') ||
        (filtro === 'expirados' && status === 'expirado');
      return matchSearch && matchFilter;
    });
  }, [rachas, search, filtro, statusDe, meta]);

  const pagamentosFiltrados = useMemo(() => {
    const now = Date.now();
    return pagamentos.filter((p) => {
      if (periodoPix === 'todos') return true;
      const days = periodoPix === '30' ? 30 : 90;
      const t = new Date(p.created_at).getTime();
      return !Number.isNaN(t) && now - t <= days * 86400000;
    });
  }, [pagamentos, periodoPix]);

  const mrr = useMemo(() => {
    const now = Date.now();
    const receita30d = pagamentos
      .filter((p) => { const t = new Date(p.created_at).getTime(); return !Number.isNaN(t) && now - t <= 30 * 86400000; })
      .reduce((acc, p) => acc + toNum(p.valor), 0);
    const estimado = contagens.ativos * 49.9;
    return { receita30d, estimado };
  }, [pagamentos, contagens.ativos]);

  const conversao = useMemo(() => {
    const base = contagens.ativos + contagens.expirados;
    if (base === 0) return contagens.ativos > 0 ? 100 : 0;
    return Math.round((contagens.ativos / base) * 100);
  }, [contagens]);

  const nomeRacha = useCallback((id: string) => rachas.find((r) => r.racha_id === id)?.nome || 'Racha removido', [rachas]);
  const historicoRacha = useMemo(() => pagamentos.filter((p) => p.racha_id === historyRachaId), [pagamentos, historyRachaId]);
  const historicoNome = historyRachaId ? nomeRacha(historyRachaId) : '';

  if (authLoading || loading) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-black flex items-center justify-center px-4">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_45%),radial-gradient(ellipse_at_80%_20%,rgba(6,182,212,0.10),transparent_40%)]" />
        <div className="relative flex flex-col items-center gap-3 text-center">
          <RefreshCw className="h-7 w-7 animate-spin text-emerald-300" />
          <span className="text-xs font-bold text-zinc-300">
            {isMaster ? 'Carregando Painel Master...' : 'Validando acesso...'}
          </span>
        </div>
      </div>
    );
  }

  if (!isMaster) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-black flex items-center justify-center px-4 py-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.10),transparent_45%),radial-gradient(ellipse_at_80%_20%,rgba(6,182,212,0.08),transparent_40%)]" />
        <div className="relative w-full max-w-md rounded-3xl border border-rose-500/40 bg-zinc-950/95 p-7 text-center shadow-[0_0_32px_rgba(244,63,94,0.12)] backdrop-blur-md">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-400">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-white">Acesso Restrito</h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Esta �rea � exclusiva do Super Admin. Sua conta n�o possui permiss�o.
          </p>

          <div className="mt-7 flex flex-col gap-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 text-xs font-black uppercase tracking-wider text-rose-200 transition hover:border-rose-400/60 hover:bg-rose-500/20 disabled:opacity-60"
              >
                <LogOut className={clsx('h-4 w-4', signingOut && 'animate-pulse')} />
                {signingOut ? 'Saindo...' : 'Sair'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login', { state: { from: '/super-admin' } })}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#19c9a0] via-[#10bfa0] to-[#0ea88f] px-4 text-xs font-black uppercase tracking-wider text-[#052a22] shadow-[0_10px_24px_rgba(16,185,150,0.2)] transition hover:brightness-110"
              >
                <LogIn className="h-4 w-4" />
                Entrar
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-4 text-xs font-black uppercase tracking-wider text-zinc-200 transition hover:bg-zinc-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const kpis = [
    { label: 'Total de Rachas', value: contagens.total, Icon: Crown, border: 'border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.12)]', icon: 'text-cyan-300 border-cyan-400/30 bg-cyan-400/10', bar: 'bg-cyan-400', pct: 100, sub: 'base total' },
    { label: 'Ativos (Pagos)', value: contagens.ativos, Icon: CheckCircle2, border: 'border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.15)]', icon: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10', bar: 'bg-emerald-400', pct: contagens.total ? (contagens.ativos / contagens.total) * 100 : 0, sub: `${contagens.total ? Math.round((contagens.ativos / contagens.total) * 100) : 0}% do total` },
    { label: 'Em Trial (7 dias)', value: contagens.trial, Icon: Clock3, border: 'border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.12)]', icon: 'text-amber-300 border-amber-400/30 bg-amber-400/10', bar: 'bg-amber-400', pct: contagens.total ? (contagens.trial / contagens.total) * 100 : 0, sub: `${contagens.total ? Math.round((contagens.trial / contagens.total) * 100) : 0}% do total` },
    { label: 'Expirados / Bloqueados', value: contagens.expirados, Icon: AlertTriangle, border: 'border-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.12)]', icon: 'text-rose-300 border-rose-400/30 bg-rose-400/10', bar: 'bg-rose-400', pct: contagens.total ? (contagens.expirados / contagens.total) * 100 : 0, sub: `${contagens.total ? Math.round((contagens.expirados / contagens.total) * 100) : 0}% do total` },
    { label: 'Receita Estimada (MRR)', value: formatarMoeda(mrr.estimado), Icon: Wallet, border: 'border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.15)]', icon: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10', bar: 'bg-emerald-400', pct: contagens.total ? (contagens.ativos / contagens.total) * 100 : 0, sub: `Recebido (30d): ${formatarMoeda(mrr.receita30d)}` },
    { label: 'Conversão (Trial → Pago)', value: `${conversao}%`, Icon: TrendingUp, border: 'border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.12)]', icon: 'text-cyan-300 border-cyan-400/30 bg-cyan-400/10', bar: 'bg-cyan-400', pct: conversao, sub: `${contagens.ativos} pagos / ${contagens.ativos + contagens.expirados || 0} base` },
  ];
  const statusBadge = (status: StatusRacha) => {
    if (status === 'ativo') return 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300';
    if (status === 'trial') return 'border-amber-400/50 bg-amber-400/10 text-amber-300';
    return 'border-rose-400/50 bg-rose-400/10 text-rose-300';
  };
  const statusBorder = (status: StatusRacha) => {
    if (status === 'ativo') return 'border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.10)]';
    if (status === 'trial') return 'border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.10)]';
    return 'border-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.10)]';
  };

  const emptyCopy: Record<Filtro, { title: string; desc: string }> = {
    todos: { title: 'Nenhum racha cadastrado', desc: 'Quando um cliente criar um racha, ele aparecerá aqui automaticamente.' },
    ativos: { title: 'Nenhum racha ativo no momento', desc: 'Não há assinaturas pagas ativas. Libere um Pix ou volte para a visão geral.' },
    trial: { title: 'Nenhum racha em trial no momento', desc: 'Nenhum cliente está no período de 7 dias de teste agora.' },
    expirados: { title: 'Nenhum racha expirado no momento', desc: 'Ótimo sinal: não há clientes bloqueados ou com acesso vencido.' },
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-black text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.13),transparent_42%),radial-gradient(ellipse_at_85%_15%,rgba(6,182,212,0.10),transparent_38%),radial-gradient(ellipse_at_50%_100%,rgba(16,185,129,0.06),transparent_45%)]" />
      <div className="relative mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 lg:py-8">

        <header className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-400/10 text-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.25)]">
                <Crown className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-xl font-black uppercase tracking-tight text-white sm:text-2xl">Painel Master</h1>
                  <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.18em] text-amber-200">
                    Super Admin • Master
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-zinc-400">
                  {user?.email} <span className="text-zinc-600">•</span> <span className="text-emerald-300/90">FutCRM SaaS</span>
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="font-semibold text-emerald-300">Sistema Online</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-zinc-500" />
                {lastUpdated ? `Atualizado às ${lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Aguardando sincronização'}
              </span>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={() => copiarTexto(PIX_KEY, () => setCopiedPix(true))}
              className={clsx(
                'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-[11px] font-black uppercase tracking-wider transition',
                copiedPix
                  ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-200'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
              )}
              title={PIX_KEY}
            >
              {copiedPix ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedPix ? 'Chave Pix copiada!' : 'Copiar Chave Pix'}
            </button>
            <button
              type="button"
              onClick={carregar}
              disabled={refreshing}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-4 text-[11px] font-black uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-400/20 disabled:opacity-60"
            >
              <RefreshCw className={clsx('h-4 w-4', refreshing && 'animate-spin')} />
              {refreshing ? 'Sincronizando...' : 'Atualizar'}
            </button>

            <div className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-zinc-950/70 p-1.5 backdrop-blur-md sm:ml-1">
              {isAuthenticated ? (
                <>
                  <span className="inline-flex items-center gap-2 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-amber-200">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    SUPER ADMIN
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="inline-flex min-h-[36px] items-center justify-center gap-2 rounded-lg border border-rose-400/30 bg-rose-500/5 px-3 text-[10px] font-black uppercase tracking-wider text-rose-200 transition hover:border-rose-400/60 hover:bg-rose-500/15 hover:text-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40 disabled:cursor-not-allowed disabled:opacity-60"
                    title="Sair da conta"
                  >
                    <LogOut className={clsx('h-3.5 w-3.5', signingOut && 'animate-pulse')} />
                    {signingOut ? 'Saindo...' : 'Sair'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login', { state: { from: '/super-admin' } })}
                  className="inline-flex min-h-[36px] items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#19c9a0] via-[#10bfa0] to-[#0ea88f] px-4 text-[10px] font-black uppercase tracking-wider text-[#052a22] shadow-[0_8px_20px_rgba(16,185,150,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/60"
                  title="Entrar como Super Admin"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Entrar
                </button>
              )}
            </div>
          </div>
        </header>

        {error && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-xs font-semibold text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 break-words">{success}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-6">
          {kpis.map(({ label, value, Icon, border, icon, bar, pct, sub }) => (
            <div key={label} className={clsx('relative overflow-hidden rounded-2xl border bg-zinc-950/95 p-4 backdrop-blur-md', border)}>
              <div className="flex items-start justify-between gap-2">
                <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', icon)}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-zinc-400">{Math.round(pct)}%</span>
              </div>
              <div className="mt-3 min-w-0">
                <span className="block truncate text-2xl font-black leading-none tabular-nums tracking-tight text-white">{value}</span>
                <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</span>
                <span className="mt-1 block truncate text-[10px] text-zinc-500">{sub}</span>
              </div>
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/5">
                <div className={clsx('h-full rounded-full transition-all duration-500', bar)} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="inline-flex w-full max-w-full gap-1 rounded-2xl border border-white/10 bg-zinc-950/80 p-1 backdrop-blur-md sm:w-auto">
            {([
              { id: 'rachas' as Tab, label: 'Rachas Cadastrados', count: contagens.total, Icon: Users },
              { id: 'pix' as Tab, label: 'Histórico de Liberações Pix', count: pagamentos.length, Icon: History },
            ]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={clsx(
                  'inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-3 text-[11px] font-black uppercase tracking-wider transition sm:flex-none sm:px-4',
                  tab === t.id ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                <t.Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.label}</span>
                <span className={clsx('rounded-md px-1.5 py-0.5 text-[10px] tabular-nums', tab === t.id ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/5 text-zinc-500')}>
                  {t.count}
                </span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500">Valor referência: <span className="font-semibold text-zinc-300">{MONTHLY_PRICE}/mês</span></p>
        </div>
        {tab === 'rachas' && (
          <>
            <div className="mt-4 rounded-2xl border border-white/10 bg-zinc-950/80 p-3 backdrop-blur-md sm:p-4">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nome, ID do racha ou admin..."
                  className="min-h-[46px] w-full rounded-xl border border-white/10 bg-black/60 pl-9 pr-3 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500/10"
                />
              </div>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {FILTROS.map((item) => {
                  const count = item.id === 'todos' ? contagens.total : item.id === 'ativos' ? contagens.ativos : item.id === 'trial' ? contagens.trial : contagens.expirados;
                  const active = filtro === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFiltro(item.id)}
                      className={clsx(
                        'inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border px-3.5 text-[11px] font-black uppercase tracking-wider transition',
                        active ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200' : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                      )}
                    >
                      <span>{item.label}</span>
                      <span className={clsx('rounded-md px-1.5 py-0.5 text-[10px] tabular-nums', active ? 'bg-cyan-300/20 text-cyan-100' : 'bg-black/40 text-zinc-500')}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filtrados.map((racha) => {
                const status = statusDe.get(racha.racha_id) ?? 'expirado';
                const vencimento = status === 'ativo' ? racha.paid_until : racha.trial_ends_at;
                const ocupado = actionId === racha.racha_id;
                const m = meta[racha.racha_id];
                const prazo = prazoInfo(status, racha);
                const barColor = prazo.tone === 'emerald' ? 'bg-emerald-400' : prazo.tone === 'amber' ? 'bg-amber-400' : 'bg-rose-400';
                return (
                  <article key={racha.racha_id} className={clsx('flex min-w-0 flex-col rounded-2xl border bg-zinc-950/95 p-4 backdrop-blur-md', statusBorder(status))}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-sm font-black text-white">{racha.nome}</h2>
                        <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                          {m?.ownerName ? <span className="text-zinc-300">{m.ownerName}</span> : <span className="text-zinc-500">Admin não identificado</span>}
                        </p>
                      </div>
                      <span className={clsx('shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wider', statusBadge(status))}>
                        {status === 'ativo' ? 'ATIVO' : status === 'trial' ? 'TRIAL' : 'EXPIRADO'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => copiarTexto(racha.racha_id, () => setCopiedId(racha.racha_id))}
                      className="mt-3 inline-flex max-w-full items-center gap-2 self-start rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-left text-[10px] text-zinc-400 transition hover:border-cyan-400/40 hover:text-white"
                      title="Copiar ID do racha"
                    >
                      {copiedId === racha.racha_id ? <Check className="h-3 w-3 shrink-0 text-emerald-300" /> : <Copy className="h-3 w-3 shrink-0 text-zinc-500" />}
                      <span className="truncate font-mono">{copiedId === racha.racha_id ? 'ID copiado!' : racha.racha_id}</span>
                    </button>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                      <div className="min-w-0 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2">
                        <span className="block font-bold uppercase tracking-wider text-zinc-500">Criado em</span>
                        <span className="mt-0.5 block truncate text-zinc-200">{formatarData(racha.criado_em)}</span>
                      </div>
                      <div className="min-w-0 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2">
                        <span className="block font-bold uppercase tracking-wider text-zinc-500">Jogadores</span>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-zinc-200">
                          <Users className="h-3 w-3 text-zinc-500" /> {m?.playerCount ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="truncate font-medium text-zinc-300">{prazo.label}</span>
                        <span className="shrink-0 text-zinc-500">{formatarData(vencimento)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                        <div className={clsx('h-full rounded-full transition-all', barColor)} style={{ width: `${prazo.pct}%` }} />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => liberar(racha, 30, 49.9, 'Pix confirmado manualmente (+30 dias)')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-400/10 px-2 text-[10px] font-black uppercase tracking-wider text-emerald-200 transition hover:bg-emerald-400/20 disabled:opacity-60"
                      >
                        {ocupado ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />}
                        +30 dias (Pix)
                      </button>
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => liberar(racha, 90, 149.7, 'Pix confirmado manualmente (+90 dias)')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-400/10 px-2 text-[10px] font-black uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-400/20 disabled:opacity-60"
                      >
                        {ocupado ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Crown className="h-3.5 w-3.5" />}
                        +90 dias
                      </button>
                      <button
                        type="button"
                        disabled={ocupado || status === 'expirado'}
                        onClick={() => bloquear(racha)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/5 px-2 text-[10px] font-black uppercase tracking-wider text-rose-300 transition hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Bloquear
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryRachaId(racha.racha_id)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2 text-[10px] font-black uppercase tracking-wider text-zinc-200 transition hover:bg-white/10"
                      >
                        <History className="h-3.5 w-3.5" />
                        Histórico
                      </button>
                    </div>
                  </article>
                );
              })}

              {filtrados.length === 0 && (
                <div className="col-span-full rounded-2xl border border-white/10 bg-zinc-950/90 p-8 text-center backdrop-blur-md sm:p-10">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                    <Search className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-black text-white">{emptyCopy[filtro].title}</h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-400">{emptyCopy[filtro].desc}</p>
                  <button
                    type="button"
                    onClick={() => { setFiltro('todos'); setSearch(''); }}
                    className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-5 text-[11px] font-black uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-400/20"
                  >
                    Ver Todos
                  </button>
                </div>
              )}
            </div>
          </>
        )}
        {tab === 'pix' && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-zinc-950/80 p-3 backdrop-blur-md sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wide text-white">Histórico de Liberações Pix</h2>
                <p className="mt-1 text-xs text-zinc-400">Ativações e renovações manuais registradas no painel.</p>
              </div>
              <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {([
                  { id: '30' as const, label: '30 dias' },
                  { id: '90' as const, label: '90 dias' },
                  { id: 'todos' as const, label: 'Todo período' },
                ]).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeriodoPix(p.id)}
                    className={clsx(
                      'min-h-[40px] shrink-0 rounded-xl border px-3 text-[11px] font-black uppercase tracking-wider transition',
                      periodoPix === p.id ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200' : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {pagamentosFiltrados.map((p) => (
                <div key={p.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-white/10 bg-black/30 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-white">{nomeRacha(p.racha_id)}</span>
                      <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-300">
                        +{p.dias_adicionados}d
                      </span>
                      <span className="inline-flex shrink-0 items-center rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-zinc-300">
                        {(p.metodo || 'pix').toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-zinc-400">
                      {formatarDataHora(p.created_at)} <span className="text-zinc-600">•</span> por <span className="text-zinc-300">{p.liberado_por_email || 'sistema'}</span>
                    </p>
                    {p.observacao && <p className="mt-1 truncate text-[11px] text-zinc-500">{p.observacao}</p>}
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <span className="text-sm font-black tabular-nums text-emerald-300">{formatarMoeda(toNum(p.valor))}</span>
                    <span className="text-[10px] font-mono text-zinc-600">{p.racha_id.slice(0, 8)}…</span>
                  </div>
                </div>
              ))}

              {pagamentosFiltrados.length === 0 && (
                <div className="rounded-xl border border-white/10 bg-black/20 p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-white">Nenhuma liberação encontrada</p>
                  <p className="mt-1 text-xs text-zinc-400">As liberações manuais de Pix aparecerão aqui.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {historyRachaId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-t-3xl border border-white/10 bg-zinc-950 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300">Histórico do Racha</p>
                <h3 className="mt-1 truncate text-base font-black text-white">{historicoNome}</h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryRachaId(null)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-5">
              {historicoRacha.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-black/20 p-6 text-center text-sm text-zinc-400">
                  Nenhum pagamento registrado para este racha.
                </div>
              ) : (
                <div className="space-y-2">
                  {historicoRacha.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">+{p.dias_adicionados} dias <span className="text-zinc-500">•</span> <span className="text-emerald-300">{formatarMoeda(toNum(p.valor))}</span></p>
                        <p className="mt-0.5 truncate text-[11px] text-zinc-400">{formatarDataHora(p.created_at)} • {p.liberado_por_email || 'sistema'}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold uppercase text-zinc-300">{(p.metodo || 'pix')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminPanel;
