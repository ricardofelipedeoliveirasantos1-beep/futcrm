import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

interface DashboardMetrics {
  total_users: number;
  total_organizations: number;
  orgs_trial: number;
  orgs_active: number;
  orgs_past_due: number;
  orgs_canceled: number;
  orgs_basico: number;
  orgs_premium: number;
  trials_active: number;
  trials_expired: number;
}

const SuperAdminPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadMetrics() {
      try {
        const { data, error } = await supabase.rpc('get_admin_dashboard_metrics');
        
        if (error) throw error;
        
        setMetrics(data as DashboardMetrics);
      } catch (err) {
        console.error(err);
        setError('Não foi possível carregar os dados administrativos.');
      } finally {
        setLoading(false);
      }
    }

    loadMetrics();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050508] p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-slate-800 rounded w-1/4"></div>
            <div className="h-4 bg-slate-800 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-32 bg-slate-800 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="min-h-screen bg-[#050508] p-8 flex items-center justify-center">
        <div className="bg-slate-900 border border-red-500/20 rounded-xl p-8 max-w-md w-full text-center">
          <i className="fa-solid fa-triangle-exclamation text-4xl text-red-500 mb-4"></i>
          <h2 className="text-xl font-bold text-white mb-2">Erro</h2>
          <p className="text-slate-400">{error || 'Não foi possível carregar os dados administrativos.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050508] p-6 lg:p-10">
      <div className="max-w-7xl mx-auto">
        <header className="mb-10">
          <h1 className="text-3xl font-black text-white uppercase tracking-wider mb-2">Super Admin FutCRM</h1>
          <p className="text-slate-400">Administração da plataforma</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Usuários */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Total Usuários</h3>
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                <i className="fa-solid fa-users"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.total_users}</p>
          </div>

          {/* Organizações */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Total Organizações</h3>
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-500">
                <i className="fa-solid fa-building"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.total_organizations}</p>
          </div>

          {/* Trial */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Orgs em Trial</h3>
              <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center text-yellow-500">
                <i className="fa-solid fa-clock"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.orgs_trial}</p>
          </div>

          {/* Ativas */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Orgs Ativas</h3>
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center text-green-500">
                <i className="fa-solid fa-check-circle"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.orgs_active}</p>
          </div>

          {/* Básico */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Plano Básico</h3>
              <div className="w-10 h-10 rounded-lg bg-slate-500/20 flex items-center justify-center text-slate-400">
                <i className="fa-solid fa-star"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.orgs_basico}</p>
          </div>

          {/* Premium */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Plano Premium</h3>
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500">
                <i className="fa-solid fa-crown"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.orgs_premium}</p>
          </div>

          {/* Canceladas */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Canceladas</h3>
              <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center text-red-500">
                <i className="fa-solid fa-ban"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.orgs_canceled}</p>
          </div>

          {/* Past Due */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-400 font-medium">Inadimplentes (Past Due)</h3>
              <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center text-orange-500">
                <i className="fa-solid fa-triangle-exclamation"></i>
              </div>
            </div>
            <p className="text-3xl font-bold text-white">{metrics.orgs_past_due}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminPage;
