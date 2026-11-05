import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../store/AuthContext';
import { useOrganization } from '../../store/OrganizationContext';
import { 
  Users, Building, Clock, CheckCircle, Star, Crown, Ban, AlertTriangle, 
  TrendingUp, DollarSign, Search, Bell, LogOut, Shield, 
  Filter, ArrowUpDown, RefreshCw, X,
  ArrowUpRight, Settings as SettingsIcon, ShieldAlert,
  MessageSquare, BarChart3, FileText, AlertOctagon
} from 'lucide-react';
import type {
  DashboardMetrics, OrganizationAdmin, UserAdmin, TransactionAdmin,
  AdminAlert, AuditLogEntry, SupportTicket,
  PlatformNotification, SystemHealthItem, AdminGoal
} from '../../types/admin';
import {
  DEMO_ORGANIZATIONS,
  DEMO_USERS,
  DEMO_TRANSACTIONS,
  DEMO_METRICS,
  DEMO_ALERTS,
  DEMO_AUDIT_LOGS,
  DEMO_SUPPORT_TICKETS,
  DEMO_NOTIFICATIONS,
  DEMO_SYSTEM_HEALTH,
  DEMO_GOALS,
} from '../../data/adminDemoData';

import PeriodFilter from '../../components/admin/PeriodFilter';
import UsageMetrics from '../../components/admin/UsageMetrics';
import AlertCenter from '../../components/admin/AlertCenter';
import AdminAudit from '../../components/admin/AdminAudit';
import SupportModule from '../../components/admin/SupportModule';
import SystemHealth from '../../components/admin/SystemHealth';
import GoalsSection from '../../components/admin/GoalsSection';
import PlatformNotifications from '../../components/admin/PlatformNotifications';
import AdminBadge from '../../components/admin/AdminBadge';


const calculateDaysLeft = (dateString: string | null) => {
  if (!dateString) return 0;
  const endsAt = new Date(dateString);
  const now = new Date();
  const diffTime = endsAt.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const renderTrialDaysBadge = (days: number) => {
  if (days < 0) return <span className="bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-1 rounded text-[9px] font-bold leading-tight inline-flex items-center">Expirado</span>;
  if (days === 0) return <span className="bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-1 rounded text-[9px] font-bold leading-tight inline-flex items-center">Hoje</span>;
  if (days === 1) return <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-1 rounded text-[9px] font-bold leading-tight inline-flex items-center">1 dia</span>;
  if (days <= 3) return <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-1 rounded text-[9px] font-bold leading-tight inline-flex items-center">{days} dias</span>;
  return <span className="bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-1 rounded text-[9px] font-bold leading-tight inline-flex items-center">{days} dias</span>;
};

const SuperAdminPage: React.FC = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { simulationMode, setSimulationMode } = useOrganization();

  // Estados principais
  const [activeTab, setActiveTab] = useState<'dashboard' | 'organizations' | 'users' | 'archived' | 'trials' | 'metrics' | 'alerts' | 'support' | 'audit' | 'notifications' | 'settings'>('dashboard');

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationAdmin[]>([]);
  const [users, setUsers] = useState<UserAdmin[]>([]);
  const [transactions, setTransactions] = useState<TransactionAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de busca / filtro / paginação
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<string>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Estado de detalhes e modais de ação
  const [selectedOrg, setSelectedOrg] = useState<OrganizationAdmin | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState<'change_plan' | 'extend_trial' | 'suspend' | 'reactivate' | 'cancel_sub' | null>(null);
  const [actionDays, setActionDays] = useState<number>(7);
  const [actionPlan, setActionPlan] = useState<'basico' | 'premium'>('basico');
  const [actionLoading, setActionLoading] = useState(false);

  const { isDemoAuth } = useAuth();

  // Estado de suporte
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);

  // Estado de auditoria, alertas, anúncios
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const [announcements, setAnnouncements] = useState<PlatformNotification[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealthItem[]>([]);
  const [goals, setGoals] = useState<AdminGoal[]>([]);

  // Estado de filtros por período
  const [periodFilter, setPeriodFilter] = useState<string>('month');

  // Efeito de carregamento dos dados (Demo vs Real)
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);

      // Limpa dados anteriores ao carregar
      setMetrics(null);
      setOrganizations([]);
      setUsers([]);
      setTransactions([]);
      setAlerts([]);
      setSupportTickets([]);

      // Se for modo de demonstração, carrega dataset de demonstração completo
      if (isDemoAuth) {
        setMetrics(DEMO_METRICS);
        setOrganizations(DEMO_ORGANIZATIONS);
        setUsers(DEMO_USERS);
        setTransactions(DEMO_TRANSACTIONS);
        setAlerts(DEMO_ALERTS);
        setSupportTickets(DEMO_SUPPORT_TICKETS);
        setAuditLogs(DEMO_AUDIT_LOGS);
        setAnnouncements(DEMO_NOTIFICATIONS);
        setSystemHealth(DEMO_SYSTEM_HEALTH);
        setGoals(DEMO_GOALS);
        setLoading(false);
        return;
      }

      // Carrega dados reais do Supabase
        try {
          // 1. Métricas do Dashboard
          const { data: metricsData, error: metricsErr } = await supabase.rpc('get_admin_dashboard_metrics');
          if (metricsErr) throw metricsErr;
          
          // Ajusta formato de métricas caso o Supabase ainda não tenha MRR/Revenue calculados nas migrations anteriores
          const formattedMetrics: DashboardMetrics = {
            total_users: metricsData.total_users || 0,
            total_organizations: metricsData.total_organizations || 0,
            orgs_trial: metricsData.orgs_trial || 0,
            orgs_active: metricsData.orgs_active || 0,
            orgs_past_due: metricsData.orgs_past_due || 0,
            orgs_canceled: metricsData.orgs_canceled || 0,
            orgs_basico: metricsData.orgs_basico || 0,
            orgs_premium: metricsData.orgs_premium || 0,
            trials_active: metricsData.trials_active || 0,
            trials_expired: metricsData.trials_expired || 0,
            mrr: 0,
            total_revenue: 0
          };

          // 2. Organizações
          const { data: orgsData, error: orgsErr } = await supabase.rpc('get_admin_organizations');
          if (orgsErr) throw orgsErr;

          // 3. Usuários
          const { data: usersData, error: usersErr } = await supabase.rpc('get_admin_users');
          if (usersErr) throw usersErr;

          // 4. Transações e assinaturas (Tentativa de carregar das RPCs novas da Fase 3.2)
          let transData: TransactionAdmin[] = [];
          try {
            const { data: tData, error: tErr } = await supabase.rpc('get_admin_transactions');
            if (!tErr && tData) {
              transData = tData as TransactionAdmin[];
            }
          } catch (tError) {
            console.warn("RPC get_admin_transactions não executada no Supabase ainda. Usando array vazio.");
          }

          // Calcula MRR com base nos planos de organizações reais ativas
          let calculatedMRR = 0;
          if (orgsData) {
            orgsData.forEach((o: any) => {
              if (o.subscription_status === 'active') {
                calculatedMRR += o.plan_type === 'premium' ? 29.90 : 19.90;
              }
            });
          }
          formattedMetrics.mrr = calculatedMRR;

          // Soma receita de transações reais pagas
          let calculatedRevenue = 0;
          transData.forEach((t) => {
            if (t.status === 'paid') {
              calculatedRevenue += Number(t.amount);
            }
          });
          formattedMetrics.total_revenue = calculatedRevenue;

          setMetrics(formattedMetrics);
          setOrganizations((orgsData as OrganizationAdmin[]) || []);
          setUsers((usersData as UserAdmin[]) || []);
          setTransactions(transData);

          // 5. Alertas reais (tabela platform_alerts via migration 13)
          try {
            const { data: alertsData, error: alertsErr } = await supabase.rpc('get_admin_alerts', {
              p_include_resolved: false,
              p_limit: 100
            });
            if (!alertsErr && alertsData && alertsData.length > 0) {
              // Mapeia formato da RPC para o tipo AdminAlert do frontend
              const mappedAlerts: AdminAlert[] = alertsData.map((a: any) => ({
                id: a.id,
                title: a.title,
                description: a.message,
                severity: a.severity as any,
                category: a.type.startsWith('trial') ? 'TRIAL' : 'FINANCEIRO',
                organization_id: a.organization_id,
                organization_name: a.organization_name,
                created_at: a.created_at,
                resolved: !!a.resolved_at,
              }));
              setAlerts(mappedAlerts);
            } else {
              // Nenhum alerta real ainda — limpar mocks para não enganar o admin
              setAlerts([]);
            }
          } catch {
            console.warn('RPC get_admin_alerts não disponível ainda. Migration 13 pendente.');
          }

          // 6. Tickets de suporte reais com mensagens
          try {
            const { data: supportData, error: supportErr } = await supabase.rpc('get_admin_support_tickets_v2', {
              p_limit: 100
            });
            if (!supportErr && supportData) {
              setSupportTickets(supportData as SupportTicket[]);
            } else {
              setSupportTickets([]);
            }
          } catch {
            console.warn('RPC get_admin_support_tickets_v2 não disponível ainda. Migration 15 pendente.');
            setSupportTickets([]);
          }

        } catch (err: any) {
          console.error(err);
          const isDev = import.meta.env.DEV || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));
          if (isDev) {
            console.warn('Fallback para dados de demonstração devido à ausência das RPCs de produção.');
            setMetrics(DEMO_METRICS);
            setOrganizations(DEMO_ORGANIZATIONS);
            setUsers(DEMO_USERS);
            setTransactions(DEMO_TRANSACTIONS);
            setAlerts(DEMO_ALERTS);
            setSupportTickets(DEMO_SUPPORT_TICKETS);
            setAuditLogs(DEMO_AUDIT_LOGS);
            setAnnouncements(DEMO_NOTIFICATIONS);
            setSystemHealth(DEMO_SYSTEM_HEALTH);
            setGoals(DEMO_GOALS);
          } else {
            setError('Não foi possível carregar os dados administrativos reais. Verifique as migrations.');
          }
        } finally {
          setLoading(false);
        }
      }

    loadData();
  }, []);

  // Handler de Logout
  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  // Handler para ordenar colunas
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Processamento e filtragem de organizações
  const filteredOrganizations = organizations
    .filter(org => {
      let effectiveStatus = org.subscription_status;
      if (org.subscription_status === 'trial' && org.trial_ends_at && new Date(org.trial_ends_at) < new Date()) {
        effectiveStatus = 'expired';
      }

      // Filtro da Aba Atual (Ativos, Trials, Arquivados)
      if (activeTab === 'organizations') {
        if (effectiveStatus !== 'active' && effectiveStatus !== 'past_due') return false;
      } else if (activeTab === 'trials') {
        if (effectiveStatus !== 'trial') return false;
      } else if (activeTab === 'archived') {
        if (effectiveStatus !== 'expired' && effectiveStatus !== 'canceled') return false;
      }

      const matchSearch = org.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (org.owner_name && org.owner_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (org.owner_email && org.owner_email.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchStatus = statusFilter === 'all' || effectiveStatus === statusFilter;
      const matchPlan = planFilter === 'all' || org.plan_type === planFilter;

      return matchSearch && matchStatus && matchPlan;
    })
    .sort((a: any, b: any) => {
      let comparison = 0;
      if (sortField === 'member_count') {
        comparison = a[sortField] - b[sortField];
      } else {
        const valA = a[sortField] ? String(a[sortField]).toLowerCase() : '';
        const valB = b[sortField] ? String(b[sortField]).toLowerCase() : '';
        comparison = valA.localeCompare(valB);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  // Paginação
  const totalPages = Math.ceil(filteredOrganizations.length / itemsPerPage);
  const paginatedOrgs = filteredOrganizations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Executar Ações Administrativas (Demo vs Real)
  const executeAdminAction = async () => {
    if (!selectedOrg) return;
    setActionLoading(true);

    // Modo de demonstração: simulação em memória
    if (isDemoAuth) {
      setTimeout(() => {
        setOrganizations(prev =>
          prev.map(org => {
            if (org.organization_id !== selectedOrg.organization_id) return org;
            if (actionType === 'change_plan') {
              return { ...org, plan_type: actionPlan };
            }
            if (actionType === 'extend_trial') {
              const curDate = org.trial_ends_at ? new Date(org.trial_ends_at) : new Date();
              const newEnds = new Date(curDate.getTime() + actionDays * 86400000).toISOString();
              return { ...org, trial_ends_at: newEnds, subscription_status: 'trial' };
            }
            if (actionType === 'suspend') {
              return { ...org, subscription_status: 'past_due' };
            }
            if (actionType === 'reactivate') {
              return { ...org, subscription_status: 'active', plan_type: actionPlan || org.plan_type };
            }
            if (actionType === 'cancel_sub') {
              return { ...org, subscription_status: 'canceled' };
            }
            return org;
          })
        );
        setActionLoading(false);
        setIsActionModalOpen(false);
        setActionType(null);
        setSelectedOrg(null);
      }, 100);
      return;
    }

    // Chamada das RPCs Reais no Supabase
      try {
        let success = false;
        let errMessage = '';

        if (actionType === 'change_plan') {
          const { data, error } = await supabase.rpc('admin_update_organization_plan', {
            p_org_id: selectedOrg.organization_id,
            p_plan_type: actionPlan
          });
          if (error) errMessage = error.message;
          else success = data;
        } else if (actionType === 'extend_trial') {
          const { data, error } = await supabase.rpc('admin_extend_organization_trial', {
            p_org_id: selectedOrg.organization_id,
            p_days: actionDays
          });
          if (error) errMessage = error.message;
          else success = data;
        } else if (actionType === 'suspend') {
          const { data, error } = await supabase.rpc('admin_suspend_organization', {
            p_org_id: selectedOrg.organization_id
          });
          if (error) errMessage = error.message;
          else success = data;
        } else if (actionType === 'reactivate') {
          const { error } = await supabase.rpc('reactivate_organization', {
            p_organization_id: selectedOrg.organization_id,
            p_plan_type: actionPlan || selectedOrg.plan_type
          });
          if (error) errMessage = error.message;
          else success = true;
        } else if (actionType === 'cancel_sub') {
          const { data, error } = await supabase.rpc('admin_cancel_organization_subscription', {
            p_org_id: selectedOrg.organization_id
          });
          if (error) errMessage = error.message;
          else success = data;
        }

        if (success) {
          if (actionType === 'reactivate') {
            console.log('Organização reativada com sucesso.');
          } else {
            console.log('Ação realizada com sucesso!');
          }
          
          // Recarregar os dados a partir do Supabase como fonte da verdade
          try {
            const { data: orgsData } = await supabase.rpc('get_admin_organizations');
            if (orgsData) {
              setOrganizations(orgsData as OrganizationAdmin[]);
            }
          } catch (e) {
            console.error("Erro no refetch das organizações:", e);
          }

          setActionLoading(false);
          
          // Deferir o unmount do Modal e Drawer para evitar o crash de reconciliação do React (insertBefore no Node)
          setTimeout(() => {
            setIsActionModalOpen(false);
            setActionType(null);
            setSelectedOrg(null);
          }, 50);
          
          return;
        } else {
          console.error(`Erro na execução: ${errMessage || 'Ação falhou.'}`);
        }
      } catch (err: any) {
        console.error('Erro ao executar mutação no Supabase.', err);
      } finally {
        setActionLoading(false);
    }
  };

  // Helper para formatar moeda
  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  // Helper para formatar inteiros sem decimais
  const formatInteger = (val: number) => {
    return Math.round(val).toLocaleString('pt-BR');
  };

  // Helper para formatar método de pagamento
  const formatPaymentMethod = (method: string) => {
    switch(method) {
      case 'pix': return 'Pix';
      case 'credit_card': return 'Crédito';
      case 'debit_card': return 'Débito';
      default: return method;
    }
  };

  // Helper para formatar datas curtas
  const formatDate = (isoStr: string | null) => {
    if (!isoStr) return '-';
    return new Date(isoStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  // HELPER PARA CHART SVG CRESCIMENTO (Novas Orgs por Mês)
  // Simulação de crescimento cumulativo nos últimos 6 meses
  const renderGrowthChart = () => {
    // Sem histórico real por enquanto, exibe vazio/zeros
    const data = [0, 0, 0, 0, 0, 0];
    const months = ['Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago'];
    const height = 150;
    const width = 340;
    const padding = 30;
    const chartHeight = height - padding * 2;
    const chartWidth = width - padding * 2;

    const maxVal = Math.max(...data) + 2;
    const points = data.map((val, index) => {
      const x = padding + (index * (chartWidth / (data.length - 1)));
      const y = height - padding - (val * (chartHeight / maxVal));
      return { x, y, val };
    });

    const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');
    const areaPoints = `${points[0].x},${height - padding} ${polylinePoints} ${points[points.length - 1].x},${height - padding}`;

    return (
      <svg className="w-full h-full min-h-[160px]" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {/* Linhas de Grade de Fundo */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
        <line x1={padding} y1={padding + chartHeight/2} x2={width - padding} y2={padding + chartHeight/2} stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.1)" />

        {/* Área Sombreada */}
        <polygon points={areaPoints} fill="url(#cyanGradient)" />

        {/* Linha do Gráfico */}
        <polyline fill="none" stroke="#00f0ff" strokeWidth="3" points={polylinePoints} className="drop-shadow-[0_0_6px_rgba(0,240,255,0.4)]" />

        {/* Pontos de Dados */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4" fill="#050508" stroke="#00f0ff" strokeWidth="2" />
            <text x={p.x} y={height - 10} fill="#64748b" fontSize="10" textAnchor="middle">{months[i]}</text>
            <text x={p.x} y={p.y - 8} fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">{p.val}</text>
          </g>
        ))}
      </svg>
    );
  };

  // HELPER PARA CHART SVG RECEITA (MRR Histórico)
  const renderRevenueChart = () => {
    // Sem histórico real por enquanto, exibe vazio/zeros
    const data = [0, 0, 0, 0, 0, 0];
    const months = ['Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago'];
    const height = 150;
    const width = 340;
    const padding = 30;
    const chartHeight = height - padding * 2;
    const chartWidth = width - padding * 2;

    const maxVal = 400;
    const barWidth = 20;

    return (
      <svg className="w-full h-full min-h-[160px]" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id="greenGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00ff88" />
            <stop offset="100%" stopColor="#00f0ff" />
          </linearGradient>
        </defs>
        {/* Linhas de Grade */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
        <line x1={padding} y1={padding + chartHeight/2} x2={width - padding} y2={padding + chartHeight/2} stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.1)" />

        {/* Barras */}
        {data.map((val, i) => {
          const x = padding + (i * (chartWidth / (data.length - 1))) - barWidth / 2;
          const barHeight = val * (chartHeight / maxVal);
          const y = height - padding - barHeight;

          return (
            <g key={i}>
              <rect x={x} y={y} width={barWidth} height={barHeight} fill="url(#greenGradient)" rx="3" className="drop-shadow-[0_0_4px_rgba(0,255,136,0.2)]" />
              <text x={x + barWidth/2} y={height - 10} fill="#64748b" fontSize="10" textAnchor="middle">{months[i]}</text>
              <text x={x + barWidth/2} y={y - 8} fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle">{Math.round(val)}</text>
            </g>
          );
        })}
      </svg>
    );
  };

  // HELPER PARA CHART SVG PLANOS (Mix Donut)
  const renderPlanDonut = () => {
    if (!metrics) return null;
    const total = metrics.orgs_basico + metrics.orgs_premium;
    const basicoPercent = total > 0 ? (metrics.orgs_basico / total) * 100 : 0;
    const premiumPercent = total > 0 ? (metrics.orgs_premium / total) * 100 : 0;

    // Circunferência de raio 35: 2 * pi * 35 = 219.9
    const r = 35;
    const circ = 2 * Math.PI * r;
    const basicoDash = (basicoPercent / 100) * circ;
    const premiumDash = (premiumPercent / 100) * circ;

    return (
      <div className="flex items-center justify-around h-full min-h-[140px]">
        <svg className="w-32 h-32" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} fill="transparent" stroke="#0f172a" strokeWidth="12" />
          {/* Anel Premium */}
          <circle cx="50" cy="50" r={r} fill="transparent" stroke="#f59e0b" strokeWidth="12" 
            strokeDasharray={`${premiumDash} ${circ - premiumDash}`} 
            strokeDashoffset="0"
            transform="rotate(-90 50 50)" 
          />
          {/* Anel Básico */}
          <circle cx="50" cy="50" r={r} fill="transparent" stroke="#64748b" strokeWidth="12" 
            strokeDasharray={`${basicoDash} ${circ - basicoDash}`} 
            strokeDashoffset={-premiumDash}
            transform="rotate(-90 50 50)" 
          />
          {/* Texto Central */}
          <text x="50" y="55" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">SaaS</text>
        </svg>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            <div>
              <p className="text-xs text-slate-400 font-medium">Premium</p>
              <p className="text-sm font-bold text-white">{metrics.orgs_premium} orgs ({Math.round(premiumPercent)}%)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-slate-500"></span>
            <div>
              <p className="text-xs text-slate-400 font-medium">Básico</p>
              <p className="text-sm font-bold text-white">{metrics.orgs_basico} orgs ({Math.round(basicoPercent)}%)</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // HELPER PARA BADGES DE STATUS COMERCIAL
  const renderStatusBadge = (status: string) => {
    const variantMap: Record<string, 'active' | 'trial' | 'past_due' | 'canceled' | 'expired' | 'suspended' | 'info'> = {
      trial: 'trial',
      active: 'active',
      past_due: 'past_due',
      canceled: 'canceled',
      expired: 'expired',
      suspended: 'suspended',
    }
    return <AdminBadge variant={variantMap[status] || 'info'} />
  }

  // HELPER PARA BADGES DE PLANO
  const renderPlanBadge = (plan: string) => {
    return <AdminBadge variant={plan === 'premium' ? 'premium' : 'basic'} />
  }

  // HELPER PARA BADGES DE PAGAMENTO
  const renderPaymentStatusBadge = (status: string) => {
    const variantMap: Record<string, 'paid' | 'pending' | 'failed' | 'refunded' | 'canceled' | 'info'> = {
      paid: 'paid',
      pending: 'pending',
      failed: 'failed',
      refunded: 'refunded',
      canceled: 'canceled',
    }
    return <AdminBadge variant={variantMap[status] || 'info'} />
  }

  return (
    <div className="flex h-screen bg-[#050508] overflow-hidden text-slate-200">
      {/* SIDEBAR ADMINISTRATIVA */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-950 border-r border-slate-900 shrink-0">
        <div className="h-16 px-6 flex items-center border-b border-slate-900 gap-2">
          <Building className="w-6 h-6 text-primary" />
          <span className="text-lg font-black text-white tracking-widest uppercase">
            CRM<span className="text-primary">FUT</span> <span className="text-[10px] font-bold text-slate-400 border border-slate-700 px-1 py-0.5 rounded bg-slate-900 ml-1">ADM</span>
          </span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          <button 
            onClick={() => { setActiveTab('dashboard'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'dashboard' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <TrendingUp className="w-5 h-5" /> Dashboard
          </button>

          <div className="pt-3 pb-1 px-4">
            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Clientes</span>
          </div>

          <button 
            onClick={() => { setActiveTab('organizations'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'organizations' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <Building className="w-5 h-5" /> Ativos
          </button>
          <button 
            onClick={() => { setActiveTab('trials'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'trials' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <Clock className="w-5 h-5" /> Em Trial
          </button>
          <button 
            onClick={() => { setActiveTab('archived'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'archived' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <Ban className="w-5 h-5" /> <span>Arquivados</span>
          </button>

          <div className="pt-3 pb-1 px-4">
            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Monitoramento</span>
          </div>

          <button 
            onClick={() => { setActiveTab('metrics'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'metrics' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <BarChart3 className="w-5 h-5" /> Métricas
          </button>
          <button 
            onClick={() => { setActiveTab('alerts'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'alerts' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <AlertOctagon className="w-5 h-5" /> Alertas
          </button>
          <button 
            onClick={() => { setActiveTab('audit'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'audit' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <FileText className="w-5 h-5" /> Auditoria
          </button>

          <div className="pt-3 pb-1 px-4">
            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Atendimento</span>
          </div>

          <button 
            onClick={() => { setActiveTab('support'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'support' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <MessageSquare className="w-5 h-5" /> Suporte
          </button>
          <button 
            onClick={() => { setActiveTab('notifications'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'notifications' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <Bell className="w-5 h-5" /> Notificações
          </button>

          <div className="pt-3 pb-1 px-4">
            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Sistema</span>
          </div>

          <button 
            onClick={() => { setActiveTab('users'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'users' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <Users className="w-5 h-5" /> Usuários
          </button>
          <button 
            onClick={() => { setActiveTab('settings'); setSelectedOrg(null); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === 'settings' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <SettingsIcon className="w-5 h-5" /> Configurações
          </button>
        </nav>

        {/* LOGOUT */}
        <div className="p-4 border-t border-slate-900">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-5 h-5" /> Sair
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* HEADER / TOPBAR - Mobile: 2 lines, Desktop: 1 line */}
        <header className="bg-slate-950 border-b border-slate-900 sticky top-0 z-10 shrink-0">
          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between h-16 px-6">
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 w-80">
              <Search className="w-4 h-4 text-slate-500 mr-2" />
              <input 
                type="text" 
                placeholder="Buscar organização ou proprietário..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-transparent text-sm text-white focus:outline-none w-full"
              />
            </div>

            <div className="flex items-center gap-4">
              {/* Painel de Teste de Planos */}
              <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl px-2 py-1 gap-1">
                <span className="text-[10px] font-bold text-slate-400 mr-2 uppercase">🧪 Simulação:</span>
                <button
                  onClick={() => setSimulationMode('basic')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    simulationMode === 'basic' 
                      ? 'bg-blue-600 text-white shadow-[0_0_10px_rgba(37,99,235,0.5)]' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Básico
                </button>
                <button
                  onClick={() => setSimulationMode('premium')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    simulationMode === 'premium' 
                      ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.5)]' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Premium
                </button>
                <button
                  onClick={() => setSimulationMode('normal')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    simulationMode === 'normal' 
                      ? 'bg-slate-700 text-white shadow-inner' 
                      : 'text-slate-500 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  Normal
                </button>
              </div>

              {/* Botão de Atalho para o Painel do Cliente */}
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 transition-colors shadow-sm cursor-pointer"
                title="Acessar o Painel do Cliente"
              >
                <span>Painel do Cliente</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>

              <button 
                onClick={handleLogout}
                className="p-2 text-red-400 hover:text-red-300 rounded-lg bg-slate-900 border border-slate-800"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Header - Line 1: Menu + Title + Logout */}
          <div className="flex lg:hidden items-center justify-between h-12 px-4">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-primary" />
              <select 
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as any)}
                className="bg-slate-900 border border-slate-800 text-white rounded-lg px-2 py-1 text-xs font-bold focus:outline-none max-w-[120px]"
                style={{ backgroundColor: '#0f172a', color: '#fff' }}
              >
                <option value="dashboard" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Dashboard</option>
                <option value="organizations" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Organizações</option>
                <option value="users" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Usuários</option>
                <option value="subscriptions" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Assinaturas</option>
                <option value="payments" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Pagamentos</option>
                <option value="trials" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Trials</option>
                <option value="cancelations" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Cancelamentos</option>
                <option value="metrics" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Métricas</option>
                <option value="alerts" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Alertas</option>
                <option value="audit" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Auditoria</option>
                <option value="support" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Suporte</option>
                <option value="notifications" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Notificações</option>
                <option value="settings" style={{ backgroundColor: '#0f172a', color: '#fff' }}>Configurações</option>
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/dashboard')}
                className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-1 rounded font-bold"
              >
                Cliente
              </button>
              <button 
                onClick={handleLogout}
                className="p-1.5 text-red-400 hover:text-red-300 rounded-lg bg-slate-900 border border-slate-800"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* BANNER MODO DE TESTES SUPER ADMIN */}
          <div className="bg-gradient-to-r from-blue-950/70 via-slate-900 to-indigo-950/70 border-t border-slate-800/80 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="bg-blue-600 text-white font-black text-[10px] px-2 py-0.5 rounded uppercase tracking-wider shadow-sm">
                SUPER ADMIN — MODO DE TESTES
              </span>
              <span className="text-slate-300 text-[11px] hidden sm:inline">
                Acesso irrestrito a todas as 11 abas administrativas, simulação de planos e navegação livre.
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-slate-400">Credenciais ativas:</span>
              <span className="font-mono text-cyan-400 font-semibold">admin@futcrm.test</span>
            </div>
          </div>
        </header>

        {/* VIEW / VIEWPORT CONTENT */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 bg-[#050508] relative">
          

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <p className="text-sm font-semibold text-white">{error}</p>
            </div>
          )}

          {loading ? (
            // Skeleton Loader global
            <div className="animate-pulse space-y-6 lg:space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-24 lg:h-28 bg-slate-900 border border-slate-800 rounded-xl"></div>
                ))}
              </div>
              <div className="h-48 lg:h-64 bg-slate-900 border border-slate-800 rounded-xl"></div>
            </div>
          ) : (
            <>
              {/* TAB 1: DASHBOARD */}
              {activeTab === 'dashboard' && metrics && (
                <div className="space-y-6 lg:space-y-8">
                  <PeriodFilter value={periodFilter} onChange={setPeriodFilter} />
                  {/* Grid de Cards Principais */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-5 lg:p-6 relative overflow-hidden group hover:border-primary/45 transition-colors">
                      <div className="flex items-center justify-between mb-3 lg:mb-4">
                        <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">Usuários</span>
                        <Users className="w-4 h-4 lg:w-5 lg:h-5 text-primary" />
                      </div>
                      <p className="text-xl sm:text-2xl lg:text-3xl font-black text-white">{formatInteger(metrics.total_users)}</p>
                      <div className="mt-2 text-[10px] sm:text-xs text-green-500 flex items-center gap-1 font-semibold">
                        <ArrowUpRight className="w-3 h-3 lg:w-3.5 lg:h-3.5" /> +14%
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-5 lg:p-6 relative overflow-hidden group hover:border-blue-500/45 transition-colors">
                      <div className="flex items-center justify-between mb-3 lg:mb-4">
                        <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">Orgs</span>
                        <Building className="w-4 h-4 lg:w-5 lg:h-5 text-blue-500" />
                      </div>
                      <p className="text-xl sm:text-2xl lg:text-3xl font-black text-white">{formatInteger(metrics.total_organizations)}</p>
                      <div className="mt-2 text-[10px] sm:text-xs text-green-500 flex items-center gap-1 font-semibold">
                        <ArrowUpRight className="w-3 h-3 lg:w-3.5 lg:h-3.5" /> +20%
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-5 lg:p-6 relative overflow-hidden group hover:border-yellow-500/45 transition-colors">
                      <div className="flex items-center justify-between mb-3 lg:mb-4">
                        <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">MRR</span>
                        <DollarSign className="w-4 h-4 lg:w-5 lg:h-5 text-yellow-500" />
                      </div>
                      <p className="text-xl sm:text-2xl lg:text-3xl font-black text-white">{formatCurrency(metrics.mrr)}</p>
                      <div className="mt-2 text-[10px] sm:text-xs text-green-500 flex items-center gap-1 font-semibold">
                        <ArrowUpRight className="w-3 h-3 lg:w-3.5 lg:h-3.5" /> +18.4%
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-5 lg:p-6 relative overflow-hidden group hover:border-green-500/45 transition-colors">
                      <div className="flex items-center justify-between mb-3 lg:mb-4">
                        <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">Ativas</span>
                        <CheckCircle className="w-4 h-4 lg:w-5 lg:h-5 text-green-500" />
                      </div>
                      <p className="text-xl sm:text-2xl lg:text-3xl font-black text-white">{formatInteger(metrics.orgs_active)}</p>
                      <div className="mt-2 text-[10px] sm:text-xs text-slate-400 font-semibold">
                        {formatInteger(metrics.orgs_trial)} em trial
                      </div>
                    </div>
                  </div>

                  {/* Grid Secundário de Mini Cards */}
                  <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 lg:gap-4">
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 sm:p-4">
                      <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase">Premium</p>
                      <p className="text-sm sm:text-lg font-extrabold text-yellow-400 mt-1">{formatInteger(metrics.orgs_premium)}</p>
                    </div>
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 sm:p-4">
                      <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase">Básico</p>
                      <p className="text-sm sm:text-lg font-extrabold text-blue-400 mt-1">{formatInteger(metrics.orgs_basico)}</p>
                    </div>
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 sm:p-4">
                      <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase">Em Julgamento</p>
                      <p className="text-sm sm:text-lg font-extrabold text-purple-400 mt-1">{formatInteger(metrics.orgs_trial)}</p>
                    </div>
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 sm:p-4">
                      <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase">P. Atrasado</p>
                      <p className="text-sm sm:text-lg font-extrabold text-orange-500 mt-1">{formatInteger(metrics.orgs_past_due)}</p>
                    </div>
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 sm:p-4">
                      <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase">Canceladas</p>
                      <p className="text-sm sm:text-lg font-extrabold text-slate-400 mt-1">{formatInteger(metrics.orgs_canceled)}</p>
                    </div>
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 sm:p-4">
                      <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase">Expiradas</p>
                      <p className="text-sm sm:text-lg font-extrabold text-red-500 mt-1">{formatInteger(metrics.trials_expired)}</p>
                    </div>
                  </div>


                  {/* Seção de Gráficos Nativos SVG */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-6 lg:col-span-2 space-y-4">
                      <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-primary" /> Crescimento
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 pt-4">
                        <div className="space-y-2">
                          <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Organizações Acumuladas</p>
                          {renderGrowthChart()}
                        </div>
                        <div className="space-y-2">
                          <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Evolução do MRR (R$)</p>
                          {renderRevenueChart()}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-6 space-y-4">
                      <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                        <Star className="w-4 h-4 text-amber-500" /> Planos
                      </h3>
                      {renderPlanDonut()}
                    </div>
                  </div>

                  {/* Listas Compactas / Recent Activity */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                    {/* Últimas Organizações */}
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-6">
                      <h3 className="text-sm sm:text-base font-bold text-white mb-3 sm:mb-4">Organizações Recém-Criadas</h3>
                      <div className="divide-y divide-slate-900">
                        {organizations.slice(0, 4).map((org) => (
                          <div key={org.organization_id} className="py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">{org.name}</p>
                              <p className="text-xs text-slate-400 truncate">{org.owner_email}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {renderPlanBadge(org.plan_type)}
                              {renderStatusBadge(org.subscription_status)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Últimos Pagamentos */}
                    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 sm:p-6">
                      <h3 className="text-sm sm:text-base font-bold text-white mb-3 sm:mb-4">Últimas Transações</h3>
                      <div className="divide-y divide-slate-900">
                        {transactions.slice(0, 4).map((tx) => (
                          <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">{tx.organization_name}</p>
                              <p className="text-xs text-slate-400">{formatPaymentMethod(tx.payment_method)} • {formatDate(tx.created_at)}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold text-white">{formatCurrency(tx.amount)}</p>
                              {renderPaymentStatusBadge(tx.status)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2, 3, 4: CLIENTES (Ativos, Trials, Arquivados) */}
              {['organizations', 'trials', 'archived'].includes(activeTab) && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 items-start">
                  
                  {/* Tabela Principal (Mobile-Responsive) */}
                  <div className="lg:col-span-2 bg-slate-950 border border-slate-900 rounded-xl overflow-hidden">
                    <div className="p-4 sm:p-6 border-b border-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/60">
                      <div>
                        <h2 className="text-base sm:text-lg font-bold text-white">
                          {activeTab === 'organizations' ? 'Clientes Ativos' : activeTab === 'trials' ? 'Em Trial' : 'Arquivados'}
                        </h2>
                        <p className="text-[10px] sm:text-xs text-slate-400">{filteredOrganizations.length} registros</p>
                      </div>

                      {/* Controles de Filtro rápido */}
                      <div className="flex flex-wrap items-center gap-2">
                        {activeTab === 'archived' && (
                          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-400">
                            <Filter className="w-3.5 h-3.5 mr-1" />
                            <select 
                              value={statusFilter} 
                              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                              className="bg-slate-900 text-white focus:outline-none font-semibold cursor-pointer rounded px-1 py-0.5"
                            >
                              <option value="all">Todos</option>
                              <option value="expired">Trial Expirado</option>
                              <option value="canceled">Cancelados</option>
                            </select>
                          </div>
                        )}
                        {activeTab === 'organizations' && (
                          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-400">
                            <Filter className="w-3.5 h-3.5 mr-1" />
                            <select 
                              value={statusFilter} 
                              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                              className="bg-slate-900 text-white focus:outline-none font-semibold cursor-pointer rounded px-1 py-0.5"
                            >
                              <option value="all">Status</option>
                              <option value="active">Ativas</option>
                              <option value="past_due">P. Atrasado</option>
                            </select>
                          </div>
                        )}
                        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-400">
                          <Filter className="w-3.5 h-3.5 mr-1" />
                          <select 
                            value={planFilter} 
                            onChange={(e) => { setPlanFilter(e.target.value); setCurrentPage(1); }}
                            className="bg-slate-900 text-white focus:outline-none font-semibold cursor-pointer rounded px-1 py-0.5"
                          >
                            <option value="all">Planos</option>
                            <option value="basico">Básico</option>
                            <option value="premium">Premium</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="hidden md:block">
                      <table className="w-full text-left border-collapse table-fixed">

                        {/* ── ABA ATIVOS: Organização 22% | Proprietário 24% | Plano 18% | Status 18% | Membros 10% ── */}
                        {activeTab === 'organizations' && (
                          <colgroup>
                            <col className="w-[22%]" />
                            <col className="w-[26%]" />
                            <col className="w-[18%]" />
                            <col className="w-[20%]" />
                            <col className="w-[14%]" />
                          </colgroup>
                        )}

                        {/* ── ABA TRIALS: Organização 22% | Proprietário 22% | Cadastro 22% | Tempo 17% | Plano 17% ── */}
                        {activeTab === 'trials' && (
                          <colgroup>
                            <col className="w-[22%]" />
                            <col className="w-[22%]" />
                            <col className="w-[22%]" />
                            <col className="w-[17%]" />
                            <col className="w-[17%]" />
                          </colgroup>
                        )}

                        {/* ── ABA ARQUIVADOS: Organização 22% | Proprietário 24% | Data 16% | Motivo 20% | Plano 18% ── */}
                        {activeTab === 'archived' && (
                          <colgroup>
                            <col className="w-[22%]" />
                            <col className="w-[24%]" />
                            <col className="w-[16%]" />
                            <col className="w-[20%]" />
                            <col className="w-[18%]" />
                          </colgroup>
                        )}

                        {/* ── CABEÇALHO PADRONIZADO ── */}
                        <thead>
                          <tr className="bg-slate-900/40 border-b border-slate-900 text-[10px] font-semibold text-slate-400 uppercase tracking-tight">
                            <th className="py-2.5 px-2 sm:px-3 cursor-pointer hover:text-white whitespace-nowrap" onClick={() => handleSort('name')}>
                              Organização <ArrowUpDown className="inline w-3 h-3 ml-0.5" />
                            </th>
                            <th className="py-2.5 px-2 sm:px-3 whitespace-nowrap">Proprietário</th>

                            {activeTab === 'organizations' && (
                              <>
                                <th className="py-2.5 px-2 sm:px-3 cursor-pointer hover:text-white whitespace-nowrap" onClick={() => handleSort('plan_type')}>
                                  Plano <ArrowUpDown className="inline w-3 h-3 ml-0.5" />
                                </th>
                                <th className="py-2.5 px-2 sm:px-3 cursor-pointer hover:text-white whitespace-nowrap" onClick={() => handleSort('subscription_status')}>
                                  Status <ArrowUpDown className="inline w-3 h-3 ml-0.5" />
                                </th>
                                <th className="py-2.5 px-2 sm:px-3 text-center whitespace-nowrap">Membros</th>
                              </>
                            )}

                            {activeTab === 'trials' && (
                              <>
                                <th className="py-2.5 px-2 sm:px-3 whitespace-nowrap">Cadastro / Expiração</th>
                                <th className="py-2.5 px-2 sm:px-3 whitespace-nowrap">Tempo Rest.</th>
                                <th className="py-2.5 px-2 sm:px-3 whitespace-nowrap">Plano</th>
                              </>
                            )}

                            {activeTab === 'archived' && (
                              <>
                                <th className="py-2.5 px-2 sm:px-3 whitespace-nowrap">Data do Fim</th>
                                <th className="py-2.5 px-2 sm:px-3 whitespace-nowrap">Status</th>
                                <th className="py-2.5 px-2 sm:px-3 whitespace-nowrap">Plano Anterior</th>
                              </>
                            )}
                          </tr>
                        </thead>

                        {/* ── CORPO DA TABELA ── */}
                        <tbody className="divide-y divide-slate-900 text-[11px] lg:text-xs">
                          {paginatedOrgs.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-10 text-center text-slate-500">Nenhuma organização encontrada.</td>
                            </tr>
                          ) : (
                            paginatedOrgs.map((org) => (
                              <tr
                                key={org.organization_id}
                                onClick={() => setSelectedOrg(org)}
                                className={`hover:bg-slate-900/30 cursor-pointer transition-colors ${selectedOrg?.organization_id === org.organization_id ? 'bg-primary/5' : ''}`}
                              >
                                {/* Organização */}
                                <td className="py-3 px-2 sm:px-3 font-bold text-amber-300 text-[11px] lg:text-xs leading-snug break-words">
                                  {org.name}
                                </td>

                                {/* Proprietário */}
                                <td className="py-3 px-2 sm:px-3 max-w-0">
                                  <div className="font-semibold text-white text-[11px] lg:text-xs leading-tight truncate">{org.owner_name || 'N/A'}</div>
                                  <div className="text-[9px] text-slate-400 leading-tight truncate mt-0.5">{org.owner_email || '-'}</div>
                                </td>

                                {/* ── ATIVOS ── */}
                                {activeTab === 'organizations' && (
                                  <>
                                    <td className="py-3 px-2 sm:px-3">{renderPlanBadge(org.plan_type)}</td>
                                    <td className="py-3 px-2 sm:px-3">{renderStatusBadge(org.subscription_status)}</td>
                                    <td className="py-3 px-2 sm:px-3 text-center font-semibold text-slate-300 text-xs">{org.member_count}</td>
                                  </>
                                )}

                                {/* ── TRIALS ── */}
                                {activeTab === 'trials' && (
                                  <>
                                    <td className="py-3 px-2 sm:px-3 font-mono text-[9px] lg:text-[10px] text-slate-400 leading-snug">
                                      <div className="truncate">C: {formatDate(org.created_at)}</div>
                                      <div className="truncate text-slate-500 mt-0.5">E: {formatDate(org.trial_ends_at)}</div>
                                    </td>
                                    <td className="py-3 px-2 sm:px-3">
                                      {renderTrialDaysBadge(calculateDaysLeft(org.trial_ends_at))}
                                    </td>
                                    <td className="py-3 px-2 sm:px-3">{renderPlanBadge(org.plan_type)}</td>
                                  </>
                                )}

                                {/* ── ARQUIVADOS ── */}
                                {activeTab === 'archived' && (
                                  <>
                                    <td className="py-3 px-2 sm:px-3 font-mono text-[10px] lg:text-[11px] text-slate-400 whitespace-nowrap">
                                      {formatDate(org.subscription_ends_at || org.trial_ends_at || org.created_at)}
                                    </td>
                                    <td className="py-3 px-2 sm:px-3">{renderStatusBadge(org.subscription_status)}</td>
                                    <td className="py-3 px-2 sm:px-3">{renderPlanBadge(org.plan_type)}</td>
                                  </>
                                )}
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile View for Organizations */}
                    <div className="block md:hidden divide-y divide-slate-900">
                      {paginatedOrgs.length === 0 ? (
                        <div className="p-6 text-center text-slate-500 text-sm">Nenhuma organização encontrada.</div>
                      ) : (
                        paginatedOrgs.map((org) => (
                          <div 
                            key={org.organization_id} 
                            onClick={() => setSelectedOrg(org)}
                            className={`p-4 space-y-2.5 cursor-pointer hover:bg-slate-900/20 transition-colors ${selectedOrg?.organization_id === org.organization_id ? 'bg-primary/5' : ''}`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <p className="font-bold text-amber-300 text-sm leading-tight min-w-0 break-words">{org.name}</p>
                              <AdminBadge variant="info" label={`${org.member_count} membros`} />
                            </div>
                            {activeTab === 'organizations' && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {renderPlanBadge(org.plan_type)}
                                {renderStatusBadge(org.subscription_status)}
                              </div>
                            )}

                            {activeTab === 'trials' && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {renderTrialDaysBadge(calculateDaysLeft(org.trial_ends_at))}
                                {renderPlanBadge(org.plan_type)}
                              </div>
                            )}

                            {activeTab === 'archived' && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {renderStatusBadge(org.subscription_status)}
                                {renderPlanBadge(org.plan_type)}
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-slate-500 font-bold text-[9px] uppercase">Proprietário</span>
                                <p className="text-slate-300 truncate">{org.owner_name || '-'}</p>
                              </div>
                              <div>
                                <span className="text-slate-500 font-bold text-[9px] uppercase">E-mail</span>
                                <p className="text-slate-400 truncate">{org.owner_email || '-'}</p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Paginação */}
                    {totalPages > 1 && (
                      <div className="p-3 sm:p-4 border-t border-slate-900 flex items-center justify-center gap-1.5 bg-slate-950/60">
                        <button 
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs font-semibold hover:bg-slate-900 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                        >
                          Anterior
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${
                              currentPage === page
                                ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                : 'border border-slate-800 text-slate-400 hover:bg-slate-900 hover:text-white'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                        <button 
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs font-semibold hover:bg-slate-900 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                        >
                          Próxima
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Painel Lateral de Detalhes e Ações */}
                  <div className="bg-slate-950 border border-slate-900 rounded-xl p-6 space-y-6">
                    {selectedOrg ? (
                      <>
                        <div className="flex items-start justify-between border-b border-slate-900 pb-4">
                          <div>
                            <h3 className="text-lg font-black text-white">{selectedOrg.name}</h3>
                            <p className="text-[10px] text-slate-500 font-mono mt-1">ID: {selectedOrg.organization_id}</p>
                          </div>
                          <button 
                            onClick={() => setSelectedOrg(null)}
                            className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Metadados */}
                        <div className="space-y-4 text-xs">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-slate-500 uppercase font-bold text-[10px]">Proprietário</p>
                              <p className="text-white mt-1 font-medium">{selectedOrg.owner_name || '-'}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 uppercase font-bold text-[10px]">E-mail</p>
                              <p className="text-white mt-1 font-medium truncate" title={selectedOrg.owner_email || ''}>{selectedOrg.owner_email || '-'}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-slate-500 uppercase font-bold text-[10px]">Plano Atual</p>
                              <div className="mt-1">{renderPlanBadge(selectedOrg.plan_type)}</div>
                            </div>
                            <div>
                              <p className="text-slate-500 uppercase font-bold text-[10px]">Status Assinatura</p>
                              <div className="mt-1">{renderStatusBadge(selectedOrg.subscription_status)}</div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-slate-500 uppercase font-bold text-[10px]">Criação da Org</p>
                              <p className="text-white mt-1 font-medium">{formatDate(selectedOrg.created_at)}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 uppercase font-bold text-[10px]">Membros Totais</p>
                              <p className="text-white mt-1 font-bold text-sm">{selectedOrg.member_count} jogadores</p>
                            </div>
                          </div>

                          <div className="border-t border-slate-900 pt-4 space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500">Término do Trial:</span>
                              <span className="text-white font-medium">{formatDate(selectedOrg.trial_ends_at)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500">Vencimento Cobrança:</span>
                              <span className="text-white font-medium">{formatDate(selectedOrg.subscription_ends_at)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Ações Administrativas */}
                        <div className="border-t border-slate-900 pt-6 space-y-3">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Ações Super Admin</h4>
                          
                          <div className="grid grid-cols-2 gap-2">
                            <button 
                              onClick={() => { setActionType('change_plan'); setIsActionModalOpen(true); }}
                              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs border border-slate-800 flex items-center justify-center gap-1.5"
                            >
                              <Star className="w-3.5 h-3.5 text-amber-500" /> <span>Mudar Plano</span>
                            </button>
                            <button 
                              onClick={() => { setActionType('extend_trial'); setIsActionModalOpen(true); }}
                              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs border border-slate-800 flex items-center justify-center gap-1.5"
                            >
                              <Clock className="w-3.5 h-3.5 text-yellow-500" /> <span>Estender Trial</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {['expired', 'canceled'].includes(selectedOrg.subscription_status) ? (
                              <button 
                                onClick={() => { setActionType('reactivate'); setActionPlan(selectedOrg.plan_type); setIsActionModalOpen(true); }}
                                className="px-3 py-2 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-500 font-semibold text-xs border border-green-500/20 flex items-center justify-center gap-1.5 col-span-2"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> <span>Reativar Organização</span>
                              </button>
                            ) : (
                              <>
                                {selectedOrg.subscription_status === 'past_due' ? (
                                  <button 
                                    onClick={() => { setActionType('reactivate'); setActionPlan(selectedOrg.plan_type); setIsActionModalOpen(true); }}
                                    className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs border border-slate-800 flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle className="w-3.5 h-3.5 text-green-500" /> <span>Regularizar</span>
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => { setActionType('suspend'); setIsActionModalOpen(true); }}
                                    className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs border border-slate-800 flex items-center justify-center gap-1.5"
                                  >
                                    <Ban className="w-3.5 h-3.5 text-orange-500" /> <span>Suspender</span>
                                  </button>
                                )}
                                <button 
                                  onClick={() => { setActionType('cancel_sub'); setIsActionModalOpen(true); }}
                                  className="px-3 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 font-semibold text-xs border border-red-500/20 flex items-center justify-center gap-1.5"
                                >
                                  <X className="w-3.5 h-3.5" /> <span>Cancelar Org</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="h-48 flex flex-col items-center justify-center text-slate-600 text-center">
                        <Building className="w-10 h-10 mb-2 opacity-40" />
                        <p className="text-xs font-semibold">Selecione uma organização para visualizar metadados e executar ações.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: USUÁRIOS */}
              {activeTab === 'users' && (
                <div className="bg-slate-950 border border-slate-900 rounded-xl overflow-hidden">
                  <div className="p-4 sm:p-6 border-b border-slate-900 bg-slate-950/60">
                    <h2 className="text-base sm:text-lg font-bold text-white">Usuários</h2>
                    <p className="text-[10px] sm:text-xs text-slate-400">{users.length} usuários registrados</p>
                  </div>

                  <div className="hidden md:block">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-900/40 border-b border-slate-900 text-xs font-bold text-slate-400 uppercase tracking-wider">
                          <th className="py-4 px-6">Nome / Cadastro</th>
                          <th className="py-4 px-6">E-mail</th>
                          <th className="py-4 px-6">Associações (Tenant)</th>
                          <th className="py-4 px-6 text-right">Qtd Orgs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900 text-sm">
                        {users.map((user) => (
                          <tr key={user.user_id} className="hover:bg-slate-900/20">
                            <td className="py-4 px-6">
                              <p className="text-white font-bold">{user.name || 'Sem Nome'}</p>
                              <p className="text-slate-500 text-[10px]">Cadastrado em {formatDate(user.created_at)}</p>
                            </td>
                            <td className="py-4 px-6 text-slate-300 font-mono text-xs">{user.email}</td>
                            <td className="py-4 px-6">
                              <div className="flex flex-wrap gap-1.5 max-w-sm">
                                {user.organizations.map((org, idx) => (
                                  <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-800 text-slate-300 uppercase">
                                    {org.organization_name} • <span className="text-primary">{org.role}</span>
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-4 px-6 text-right font-extrabold text-white">{user.total_organizations}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile View for Users */}
                  <div className="block md:hidden divide-y divide-slate-900">
                    {users.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 text-sm">Nenhum usuário registrado.</div>
                    ) : (
                      users.map((user) => (
                        <div key={user.user_id} className="p-4 space-y-2.5">
                          <div className="flex justify-between items-start">
                            <p className="font-bold text-white text-sm">{user.name || 'Sem Nome'}</p>
                            <AdminBadge variant="info" label={`${user.total_organizations} org(s)`} />
                          </div>
                          
                          <div className="grid grid-cols-1 gap-2 text-xs">
                            <div>
                              <span className="text-slate-500 font-bold text-[9px] uppercase">E-mail</span>
                              <p className="text-slate-300 font-mono text-[10px] truncate">{user.email}</p>
                            </div>
                            <div>
                              <span className="text-slate-500 font-bold text-[9px] uppercase">Cadastrado em</span>
                              <p className="text-slate-400">{formatDate(user.created_at)}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {user.organizations.map((org, idx) => (
                              <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold bg-slate-900 border border-slate-800 text-slate-300 uppercase">
                                {org.organization_name} • <span className="text-primary">{org.role}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB: METRICAS */}
              {activeTab === 'metrics' && (
                <UsageMetrics organizations={organizations} metrics={metrics!} />
              )}

              {/* TAB: ALERTAS */}
              {activeTab === 'alerts' && (
                <AlertCenter alerts={alerts} />
              )}

              {/* TAB: AUDITORIA */}
              {activeTab === 'audit' && (
                <AdminAudit logs={auditLogs} formatDate={formatDate} />
              )}

              {/* TAB: SUPORTE */}
              {activeTab === 'support' && (
                <SupportModule isDemo={isDemoAuth} tickets={supportTickets} onTicketUpdate={(updated) => setSupportTickets(updated)} formatDate={formatDate} />
              )}

              {/* TAB: NOTIFICACOES */}
              {activeTab === 'notifications' && (
                <PlatformNotifications notifications={announcements} formatDate={formatDate} />
              )}

              {/* TAB 6: CONFIGURAÇÕES + SAÚDE + METAS */}
              {activeTab === 'settings' && (
                <div className="space-y-6 lg:space-y-8">
                  <div className="max-w-xl bg-slate-950 border border-slate-900 rounded-xl p-6 lg:p-8 space-y-6">
                    <h2 className="text-base lg:text-lg font-bold text-white border-b border-slate-900 pb-4">Configurações</h2>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Período Padrão de Trial</label>
                        <input type="text" value="7 dias" disabled className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:outline-none opacity-60" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Preço Padrão Plano Básico</label>
                        <input type="text" value="R$ 19,90/mês" disabled className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:outline-none opacity-60" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Preço Padrão Plano Premium</label>
                        <input type="text" value="R$ 29,90/mês" disabled className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:outline-none opacity-60" />
                      </div>
                      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                        <p className="text-sm font-bold text-white flex items-center gap-2">
                          <Shield className="w-4 h-4 text-primary" /> Integração de Gateway
                        </p>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          A arquitetura do FutCRM está preparada para webhook de pagamentos e cadastros de cartões no modo inativo (esperando migrações). Nenhuma integração real com Stripe/Asaas está ativa nesta etapa.
                        </p>
                      </div>
                    </div>
                  </div>
                  <SystemHealth items={systemHealth} />
                  <GoalsSection goals={goals} formatCurrency={formatCurrency} />
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* MODAL DE CONFIRMAÇÃO DE AÇÕES CRÍTICAS */}
      {isActionModalOpen && selectedOrg && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-950 border border-slate-900 rounded-2xl max-w-md w-full p-6 space-y-6 shadow-2xl">
            
            <div className="flex items-center gap-3 border-b border-slate-900 pb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Confirmar Ação Administrativa</h3>
                <p className="text-xs text-slate-400">Organização: {selectedOrg.name}</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Mudança de Plano */}
              {actionType === 'change_plan' && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-300">Escolha o novo plano da organização:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => setActionPlan('basico')}
                      className={`p-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${actionPlan === 'basico' ? 'border-primary bg-primary/5 text-primary' : 'border-slate-800 text-slate-400 hover:border-slate-700'}`}
                    >
                      <Star className="w-4 h-4" /> <span>Básico</span>
                    </button>
                    <button 
                      onClick={() => setActionPlan('premium')}
                      className={`p-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${actionPlan === 'premium' ? 'border-primary bg-primary/5 text-primary' : 'border-slate-800 text-slate-400 hover:border-slate-700'}`}
                    >
                      <Crown className="w-4 h-4" /> <span>Premium</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Estender Trial */}
              {actionType === 'extend_trial' && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-300">Selecione a quantidade de dias para prorrogação do período de Trial:</p>
                  <select 
                    value={actionDays}
                    onChange={(e) => setActionDays(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value={7}>7 dias adicionais</option>
                    <option value={15}>15 dias adicionais</option>
                    <option value={30}>30 dias adicionais</option>
                  </select>
                </div>
              )}

              {/* Suspensão */}
              {actionType === 'suspend' && (
                <p className="text-sm text-slate-300 leading-relaxed">
                  Tem certeza que deseja **suspender** o acesso desta organização? O status mudará para **P. Atrasado**, o que restringe os acessos a módulos Premium.
                </p>
              )}

              {/* Reativar */}
              {actionType === 'reactivate' && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Deseja **reativar** o acesso? O status mudará para **Ativa** e a organização será movida para a aba de Clientes Ativos.
                  </p>
                  <p className="text-sm text-slate-300">Selecione o plano de reativação:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => setActionPlan('basico')}
                      className={`p-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${actionPlan === 'basico' ? 'border-primary bg-primary/5 text-primary' : 'border-slate-800 text-slate-400 hover:border-slate-700'}`}
                    >
                      <Star className="w-4 h-4" /> <span>Básico</span>
                    </button>
                    <button 
                      onClick={() => setActionPlan('premium')}
                      className={`p-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${actionPlan === 'premium' ? 'border-primary bg-primary/5 text-primary' : 'border-slate-800 text-slate-400 hover:border-slate-700'}`}
                    >
                      <Crown className="w-4 h-4" /> <span>Premium</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Cancelamento total */}
              {actionType === 'cancel_sub' && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                  <p className="text-sm font-semibold text-red-500 mb-1">Aviso Crítico</p>
                  <p className="text-xs text-red-400 leading-relaxed">
                    Esta ação cancela imediatamente a assinatura, invalidando a vigência e barrando a organização. Esta operação é reversível apenas reativando manualmente.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-900">
              <button 
                disabled={actionLoading}
                onClick={() => { setIsActionModalOpen(false); setActionType(null); }}
                className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
              >
                Voltar
              </button>
              <button 
                disabled={actionLoading}
                onClick={executeAdminAction}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-lg shadow-primary/20 transition-colors flex items-center gap-1.5"
              >
                {actionLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirmar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminPage;
