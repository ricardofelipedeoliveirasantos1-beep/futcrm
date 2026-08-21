import React from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Wallet, AlertTriangle, Bell, Shield } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { state } = useAppContext();
  const { currentOrganization, isPremium } = useOrganization();
  const navigate = useNavigate();

  const formatBRL = (val: number) => `R$ ${val.toFixed(2).replace('.', ',')}`;

  // Safe checks for state variables
  const selectedMonth = state?.selectedMonth || 'Agosto';
  const monthlyPayments = state?.monthlyPaymentsByMonth || {};
  const currentMonthData = monthlyPayments[selectedMonth] || {};
  const players = state?.players || [];
  const expensesList = state?.expensesList || [];
  const announcements = state?.announcements || [];

  const paidMensalistasTotal = players
    .filter((p) => p && p.category === 'mensalista' && currentMonthData[p.id])
    .reduce((acc, p) => acc + (p.value || 0), 0);

  const paidDiaristasTotal = 0;

  const expensesTotal = expensesList
    .filter((e) => e && e.paid)
    .reduce((acc, e) => acc + (e.value || 0), 0);

  const totalBalance = paidMensalistasTotal + paidDiaristasTotal - expensesTotal;

  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider">Dashboard Executivo</h1>
          <p className="text-xs text-slate-400">
            Visão geral rápida de <strong className="text-amber-300">{currentOrganization?.name || 'Seu Time'}</strong>.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 font-bold self-start sm:self-auto">
          <Shield className="w-3.5 h-3.5 text-primary" />
          <span>Plano {currentOrganization?.plan_type === 'premium' || isPremium ? 'Premium' : 'Básico'}</span>
        </div>
      </div>

      <div className="neon-card rounded-2xl p-4 space-y-3">
        <div className="flex justify-between items-center border-b border-white/10 pb-2">
          <h2 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Wallet className="w-3.5 h-3.5 text-neon-cyan" /> Balanço do Mês ({selectedMonth})
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          <div className="bg-dark-950 p-3 rounded-xl border border-white/5">
            <span className="text-[9px] font-black text-neon-green uppercase block">Mensalistas Pagos</span>
            <p className="text-base font-black text-white">{formatBRL(paidMensalistasTotal)}</p>
          </div>
          <div className="bg-dark-950 p-3 rounded-xl border border-white/5">
            <span className="text-[9px] font-black text-neon-orange uppercase block">Diaristas Pagos</span>
            <p className="text-base font-black text-white">{formatBRL(paidDiaristasTotal)}</p>
          </div>
          <div className="bg-dark-950 p-3 rounded-xl border border-white/5">
            <span className="text-[9px] font-black text-neon-red uppercase block">Despesas Mês</span>
            <p className="text-base font-black text-neon-red">{formatBRL(expensesTotal)}</p>
          </div>
          <div className="bg-dark-950 p-3 rounded-xl border border-white/5">
            <span className="text-[9px] font-black text-neon-cyan uppercase block">Caixa Atual</span>
            <p className="text-base font-black text-neon-cyan">{formatBRL(totalBalance)}</p>
          </div>
        </div>
      </div>

      {/* CARD DE AVISOS NO DASHBOARD */}
      <div className="neon-card p-4 rounded-2xl space-y-3">
        <div className="flex justify-between items-center border-b border-white/10 pb-2">
          <h3 className="text-xs font-bold text-white uppercase flex items-center gap-2">
            <Bell className="w-3.5 h-3.5 text-neon-orange" /> Mural de Avisos
          </h3>
          <button
            type="button"
            onClick={() => navigate('/notices')}
            className="text-[10px] text-neon-cyan hover:underline cursor-pointer font-bold"
          >
            Ver Todos
          </button>
        </div>

        <div className="space-y-2.5 text-xs max-h-60 overflow-y-auto custom-scrollbar">
          {announcements.length === 0 ? (
            <div className="text-center py-6 text-slate-500">Nenhum aviso ativo.</div>
          ) : (
            announcements.map((ann) => {
              const isGrave = ann.type === 'GRAVE';
              const isImportante = ann.type === 'IMPORTANTE';
              return (
                <div
                  key={ann.id}
                  className={clsx(
                    'p-3 rounded-xl border relative overflow-hidden flex gap-3 items-center',
                    isGrave
                      ? 'bg-red-500/10 border-red-500/30'
                      : isImportante
                      ? 'bg-orange-500/10 border-orange-500/30'
                      : 'bg-dark-800 border-white/10'
                  )}
                >
                  {isGrave && <div className="absolute top-0 right-0 w-1.5 h-full bg-neon-red"></div>}
                  {isImportante && <div className="absolute top-0 right-0 w-1.5 h-full bg-neon-orange"></div>}

                  <div
                    className={clsx(
                      'text-lg shrink-0',
                      isGrave ? 'text-neon-red' : isImportante ? 'text-neon-orange' : 'text-neon-cyan'
                    )}
                  >
                    {isGrave ? (
                      <AlertTriangle className="w-5 h-5 text-red-400" />
                    ) : isImportante ? (
                      <AlertTriangle className="w-5 h-5 text-orange-400" />
                    ) : (
                      <Bell className="w-5 h-5 text-cyan-400" />
                    )}
                  </div>
                  <div>
                    <h4
                      className={clsx(
                        'font-bold uppercase tracking-wide',
                        isGrave ? 'text-red-400' : isImportante ? 'text-orange-400' : 'text-slate-200'
                      )}
                    >
                      {ann.title}
                    </h4>
                    <p className="text-slate-300 mt-0.5">{ann.content}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
