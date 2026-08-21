import { TrendingUp, Users, Building, Zap, Target, BarChart3 } from 'lucide-react';
import type { OrganizationAdmin, DashboardMetrics } from '../../types/admin';

interface UsageMetricsProps {
  organizations: OrganizationAdmin[];
  metrics: DashboardMetrics;
}

function daysAgo(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  const now = new Date();
  return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
}

function formatNumber(n: number): string {
  return n.toLocaleString('pt-BR');
}

function MetricCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-slate-400 truncate">{label}</p>
          <p className="text-xl font-bold text-white">{value}</p>
        </div>
      </div>
    </div>
  );
}

function PlatformStatCard({ icon: Icon, label, value, subtitle }: { icon: React.ElementType; label: string; value: string | number; subtitle?: string }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-amber-500/10">
          <Icon className="w-5 h-5 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">{label}</p>
          <p className="text-2xl font-bold text-white mt-0.5">{value}</p>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

export default function UsageMetrics({ organizations }: UsageMetricsProps) {
  const now = new Date();

  const active7d = organizations.filter(o => {
    const days = daysAgo(o.last_activity);
    return days !== null && days <= 7;
  }).length;

  const active30d = organizations.filter(o => {
    const days = daysAgo(o.last_activity);
    return days !== null && days <= 30;
  }).length;

  const orgsActive = organizations.filter(o =>
    o.subscription_status === 'active' || o.subscription_status === 'trial'
  ).length;

  const orgsInactive = organizations.filter(o => {
    const days = daysAgo(o.last_activity);
    return days === null || days > 30;
  }).length;

  const totalPlayers = organizations.reduce((sum, o) => sum + (o.player_count ?? 0), 0);
  const totalMatches = organizations.reduce((sum, o) => sum + (o.match_count ?? 0), 0);
  const totalMembers = organizations.reduce((sum, o) => sum + o.member_count, 0);
  const totalOrgs = organizations.length || 1;
  const avgUsersPerOrg = totalMembers / totalOrgs;
  const avgPlayersPerOrg = totalPlayers / totalOrgs;

  const sortedByMatches = [...organizations]
    .sort((a, b) => (b.match_count ?? 0) - (a.match_count ?? 0))
    .slice(0, 5);
  const maxMatches = Math.max(...sortedByMatches.map(o => o.match_count ?? 0), 1);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const orgsPerDay = last7Days.map(dayStart => {
    const nextDay = new Date(dayStart);
    nextDay.setDate(nextDay.getDate() + 1);
    return organizations.filter(o => {
      if (!o.last_activity) return false;
      const act = new Date(o.last_activity);
      return act >= dayStart && act < nextDay;
    }).length;
  });
  const maxPerDay = Math.max(...orgsPerDay, 1);

  return (
    <div className="space-y-6">
      {/* Section 1: Key Metrics */}
      <div>
        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          Métricas de Atividade
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            icon={TrendingUp}
            label="Usuários Ativos (7d)"
            value={formatNumber(active7d)}
            color="bg-emerald-500/10 text-emerald-400"
          />
          <MetricCard
            icon={TrendingUp}
            label="Usuários Ativos (30d)"
            value={formatNumber(active30d)}
            color="bg-blue-500/10 text-blue-400"
          />
          <MetricCard
            icon={Building}
            label="Organizações Ativas"
            value={formatNumber(orgsActive)}
            color="bg-amber-500/10 text-amber-400"
          />
          <MetricCard
            icon={Target}
            label="Orgs sem Atividade"
            value={formatNumber(orgsInactive)}
            color="bg-red-500/10 text-red-400"
          />
        </div>
      </div>

      {/* Section 2: Platform Stats */}
      <div>
        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-amber-400" />
          Estatísticas da Plataforma
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <PlatformStatCard
            icon={Users}
            label="Jogadores Cadastrados"
            value={formatNumber(totalPlayers)}
          />
          <PlatformStatCard
            icon={BarChart3}
            label="Partidas Criadas"
            value={formatNumber(totalMatches)}
          />
          <PlatformStatCard
            icon={Users}
            label="Média de Usuários/Org"
            value={avgUsersPerOrg.toFixed(1)}
            subtitle={`${formatNumber(totalMembers)} / ${formatNumber(totalOrgs)} orgs`}
          />
          <PlatformStatCard
            icon={Users}
            label="Média de Jogadores/Org"
            value={avgPlayersPerOrg.toFixed(1)}
            subtitle={`${formatNumber(totalPlayers)} / ${formatNumber(totalOrgs)} orgs`}
          />
        </div>
      </div>

      {/* Section 3: Most Active Organizations */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-amber-400" />
          Organizações Mais Ativas
        </h3>
        {sortedByMatches.length === 0 ? (
          <p className="text-slate-500 text-sm">Nenhum dado disponível</p>
        ) : (
          <div className="space-y-3">
            {sortedByMatches.map((org, i) => {
              const pct = ((org.match_count ?? 0) / maxMatches) * 100;
              return (
                <div key={org.organization_id} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-4 text-right">{i + 1}</span>
                  <div className="w-32 sm:w-40 truncate">
                    <p className="text-sm text-amber-300 truncate">{org.name}</p>
                  </div>
                  <div className="flex-1 h-5 bg-slate-800 rounded overflow-hidden">
                    <div
                      className="h-full bg-amber-400/70 rounded"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-400 w-16 text-right tabular-nums">
                    {formatNumber(org.match_count ?? 0)} partidas
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 4: Activity Heatmap */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          Atividade nos Últimos 7 Dias
        </h3>
        <div className="flex items-end gap-2 h-32">
          {last7Days.map((day, i) => {
            const count = orgsPerDay[i];
            const pct = (count / maxPerDay) * 100;
            const dayLabel = day.toLocaleDateString('pt-BR', { weekday: 'short' });
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-slate-400 tabular-nums">{count}</span>
                <div className="w-full relative" style={{ height: '80px' }}>
                  <div
                    className="absolute bottom-0 w-full bg-amber-400/60 rounded-t"
                    style={{ height: `${Math.max(pct, 4)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 capitalize">{dayLabel}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
