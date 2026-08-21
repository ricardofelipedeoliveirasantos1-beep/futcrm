import { useState } from 'react';
import { AlertTriangle, AlertOctagon, Info, CheckCircle } from 'lucide-react';
import type { AdminAlert } from '../../types/admin';
import AdminBadge from './AdminBadge';

interface AlertCenterProps {
  alerts: AdminAlert[];
}

const AlertCenter = ({ alerts }: AlertCenterProps) => {
  const [filter, setFilter] = useState<'all' | 'grave' | 'importante' | 'normal'>('all');

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'all') return true;
    return alert.severity === filter;
  });

  const counts = {
    all: alerts.length,
    grave: alerts.filter(a => a.severity === 'grave').length,
    importante: alerts.filter(a => a.severity === 'importante').length,
    normal: alerts.filter(a => a.severity === 'normal').length,
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'grave':
        return <AdminBadge variant="alert_high" className="animate-pulse" label="Grave" />;
      case 'importante':
        return <AdminBadge variant="alert_medium" label="Importante" />;
      default:
        return <AdminBadge variant="alert_low" label="Normal" />;
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getFilterButton = (
    value: 'all' | 'grave' | 'importante' | 'normal',
    label: string,
    count: number
  ) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
        filter === value
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
          : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-300'
      }`}
    >
      {value === 'grave' && <AlertOctagon className="w-3.5 h-3.5" />}
      {value === 'importante' && <AlertTriangle className="w-3.5 h-3.5" />}
      {value === 'normal' && <Info className="w-3.5 h-3.5" />}
      {label}
      <span
        className={`px-2 py-0.5 rounded-full text-xs ${
          filter === value ? 'bg-indigo-500' : 'bg-slate-700'
        }`}
      >
        {count}
      </span>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <div className="p-2 bg-red-500/10 rounded-xl">
              <AlertOctagon className="w-6 h-6 sm:w-7 sm:h-7 text-red-400" />
            </div>
            Central de Alertas e Incidentes
          </h1>
          <p className="text-slate-400 text-sm sm:text-base">
            Monitore e gerencie todos os alertas e incidentes do sistema em tempo real
          </p>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="text-2xl font-bold text-white">{counts.all}</div>
            <div className="text-sm text-slate-400">Total</div>
          </div>
          <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
            <div className="text-2xl font-bold text-red-400">{counts.grave}</div>
            <div className="text-sm text-slate-400">Graves</div>
          </div>
          <div className="bg-orange-500/5 border border-orange-500/20 rounded-xl p-4">
            <div className="text-2xl font-bold text-orange-400">{counts.importante}</div>
            <div className="text-sm text-slate-400">Importantes</div>
          </div>
          <div className="bg-slate-500/5 border border-slate-500/20 rounded-xl p-4">
            <div className="text-2xl font-bold text-slate-400">{counts.normal}</div>
            <div className="text-sm text-slate-400">Normais</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-2 sm:gap-3">
          {getFilterButton('all', 'Todos', counts.all)}
          {getFilterButton('grave', 'Grave', counts.grave)}
          {getFilterButton('importante', 'Importante', counts.importante)}
          {getFilterButton('normal', 'Normal', counts.normal)}
        </div>

        {/* Alert List */}
        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-12 text-center">
              <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">Nenhum alerta pendente no sistema.</p>
            </div>
          ) : (
            filteredAlerts.map(alert => (
              <div
                key={alert.id}
                className={`bg-slate-800/50 border rounded-xl p-4 sm:p-5 transition-all duration-200 hover:bg-slate-800/80 ${
                  alert.resolved
                    ? 'border-emerald-500/30 opacity-70'
                    : alert.severity === 'grave'
                    ? 'border-red-500/30 shadow-lg shadow-red-500/5'
                    : alert.severity === 'importante'
                    ? 'border-orange-500/30'
                    : 'border-slate-700/50'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                  {/* Badge */}
                  <div className="flex-shrink-0">{getSeverityBadge(alert.severity)}</div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                      <h3 className="text-white font-semibold text-base sm:text-lg">{alert.title}</h3>
                      {alert.resolved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 w-fit">
                          <CheckCircle className="w-3 h-3" />
                          Resolvido
                        </span>
                      )}
                    </div>

                    <p className="text-slate-400 text-sm mb-3 line-clamp-2">{alert.description}</p>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
                      {alert.category && (
                        <span className="px-2 py-1 rounded-md bg-slate-700/50 text-slate-300 font-medium uppercase tracking-wide text-[10px]">
                          {alert.category}
                        </span>
                      )}
                      {alert.organization_name && (
                        <span className="text-amber-400 font-medium">{alert.organization_name}</span>
                      )}
                      <span className="text-slate-500">{formatDate(alert.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AlertCenter;
