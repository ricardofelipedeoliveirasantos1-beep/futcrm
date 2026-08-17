import React from 'react';
import { useAppContext } from '../store/AppContext';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';

const Dashboard: React.FC = () => {
  const { state } = useAppContext();
  const navigate = useNavigate();

  // Mock calculations for now (they should be done in a service or context)
  const formatBRL = (val: number) => `R$ ${val.toFixed(2).replace('.', ',')}`;
  
  // Calculate total paid this month (mocked logic)
  const currentMonthData = state.monthlyPaymentsByMonth[state.selectedMonth] || {};
  const paidMensalistasTotal = state.players
    .filter(p => p.category === 'mensalista' && currentMonthData[p.id])
    .reduce((acc, p) => acc + p.value, 0);

  // In a real app, we'd calculate Diaristas Pagos from match history, here we mock:
  const paidDiaristasTotal = 0; 
  
  const expensesTotal = state.expensesList
    .filter(e => e.paid)
    .reduce((acc, e) => acc + e.value, 0);

  const totalBalance = paidMensalistasTotal + paidDiaristasTotal - expensesTotal;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Dashboard Executivo</h1>
        <p className="text-xs text-slate-400">Visão geral rápida e consolidada da organização.</p>
      </div>

      <div className="neon-card rounded-2xl p-4 space-y-3">
        <div className="flex justify-between items-center border-b border-white/10 pb-2">
          <h2 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
            <i className="fa-solid fa-wallet text-neon-cyan"></i> Balanço do Mês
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
            <i className="fa-solid fa-bullhorn text-neon-orange"></i> Mural de Avisos
          </h3>
          <span onClick={() => navigate('/notices')} className="text-[10px] text-neon-cyan cursor-pointer font-bold">Ver Todos</span>
        </div>
        
        <div className="space-y-2.5 text-xs max-h-60 overflow-y-auto custom-scrollbar">
          {state.announcements.length === 0 ? (
             <div className="text-center py-4 text-slate-500">Nenhum aviso ativo.</div>
          ) : (
            state.announcements.map((ann) => {
              const isGrave = ann.type === 'GRAVE';
              const isImportante = ann.type === 'IMPORTANTE';
              return (
                <div key={ann.id} className={clsx(
                  "p-3 rounded-xl border relative overflow-hidden flex gap-3 items-center",
                  isGrave ? "bg-red-500/10 border-red-500/30 animate-glow-grave" :
                  isImportante ? "bg-orange-500/10 border-orange-500/30 animate-glow-importante" :
                  "bg-dark-800 border-white/10"
                )}>
                  {isGrave && <div className="absolute top-0 right-0 w-1.5 h-full bg-neon-red"></div>}
                  {isImportante && <div className="absolute top-0 right-0 w-1.5 h-full bg-neon-orange"></div>}
                  
                  <div className={clsx(
                      "text-lg",
                      isGrave ? "text-neon-red" : isImportante ? "text-neon-orange" : "text-neon-cyan"
                    )}>
                      {isGrave ? <i className="fa-solid fa-triangle-exclamation"></i> :
                       isImportante ? <i className="fa-solid fa-circle-exclamation"></i> :
                       <i className="fa-solid fa-bell"></i>}
                  </div>
                  <div>
                    <h4 className={clsx(
                        "font-bold uppercase tracking-wide",
                        isGrave ? "text-red-400" : isImportante ? "text-orange-400" : "text-slate-200"
                      )}>{ann.title}</h4>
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
