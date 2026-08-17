import React from 'react';
import { useAppContext } from '../store/AppContext';
import clsx from 'clsx';
import { getPositionBadgeStyle } from '../components/players/PlayerCard';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

const MonthlyPayments: React.FC = () => {
  const { state, updateState } = useAppContext();

  const mensalistas = state.players
    .filter(p => p.category === 'mensalista')
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));

  const monthMap = state.monthlyPaymentsByMonth[state.selectedMonth] || {};

  let totalPaid = 0;
  let countPaid = 0;
  let totalPend = 0;
  let countPend = 0;

  mensalistas.forEach(p => {
    const isPaid = monthMap[p.id] || false;
    const val = p.value || 60;
    if (isPaid) {
      totalPaid += val;
      countPaid++;
    } else {
      totalPend += val;
      countPend++;
    }
  });

  const togglePayment = (playerId: string) => {
    const currentStatus = monthMap[playerId] || false;
    
    updateState({
      monthlyPaymentsByMonth: {
        ...state.monthlyPaymentsByMonth,
        [state.selectedMonth]: {
          ...monthMap,
          [playerId]: !currentStatus
        }
      }
    });
  };

  const formatBRL = (val: number) => `R$ ${val.toFixed(2).replace('.', ',')}`;

  return (
    <div className="space-y-5 pb-20">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Controle de Mensalidades</h1>
        <p className="text-xs text-slate-400">Controle individual dos mensalistas.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="neon-card p-3.5 rounded-2xl border border-neon-green/40 bg-neon-green/5">
          <span className="text-[10px] font-black text-neon-green uppercase block">RECEBIDO</span>
          <p className="text-lg font-black text-white">{formatBRL(totalPaid)}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">{countPaid} jogadores</span>
        </div>

        <div className="neon-card p-3.5 rounded-2xl border border-neon-red/40 bg-neon-red/5">
          <span className="text-[10px] font-black text-neon-red uppercase block">PENDENTE</span>
          <p className="text-lg font-black text-neon-red">{formatBRL(totalPend)}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">{countPend} jogadores</span>
        </div>
      </div>

      <div className="space-y-2.5">
        {mensalistas.map(p => {
          const isPaid = monthMap[p.id] || false;
          return (
            <div key={p.id} className="flex justify-between items-center bg-dark-950 p-3 rounded-2xl border border-white/5 text-xs transition">
              <div className="flex items-center gap-3">
                <img src={p.photo || DEFAULT_PLAYER_PHOTO} alt="Foto" className="w-10 h-10 rounded-full object-cover border border-white/10" />
                <div>
                  <span className="font-bold text-white text-sm block">{p.name}</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-slate-400">Posição:</span>
                    <span className={clsx("text-[9px] px-1.5 py-0.5 rounded font-black uppercase", getPositionBadgeStyle(p.position))}>{p.position}</span>
                  </div>
                </div>
              </div>

              <button 
                type="button" 
                onClick={() => togglePayment(p.id)} 
                className={clsx(
                  "px-3.5 py-2 rounded-xl font-black text-xs cursor-pointer transition",
                  isPaid ? "bg-neon-green/20 text-neon-green border border-neon-green" : "bg-neon-red/20 text-neon-red border border-neon-red"
                )}
              >
                {isPaid ? `${formatBRL(p.value)} ✓` : formatBRL(p.value)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MonthlyPayments;
