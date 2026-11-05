import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { playerService } from '../services/playerService';
import type { PlayerCategory, LegacyPlayer, MatchFormat } from '../types';
import clsx from 'clsx';
import { getPositionBadgeStyle } from '../components/players/PlayerCard';
import { isGoalkeeper } from '../utils/positionColors';

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];
const ANOS = ['2025', '2026', '2027', '2028', '2029', '2030'];

const MonthlyPayments: React.FC = () => {
  const { state, updateState } = useAppContext();
  const { currentOrganization } = useOrganization();
  const organizationId = currentOrganization?.id;
  const activeFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';

  const [isMonthYearDropdownOpen, setIsMonthYearDropdownOpen] = useState(false);

  // Parse current month and year
  const parts = (state.selectedMonth || 'Agosto 2026').split(' ');
  const currentMonth = parts[0] || 'Agosto';
  const currentYear = parts[1] || '2026';

  const handleSelectMonth = (m: string) => {
    updateState({ selectedMonth: `${m} ${currentYear}` });
    setIsMonthYearDropdownOpen(false);
  };

  const handleSelectYear = (y: string) => {
    updateState({ selectedMonth: `${currentMonth} ${y}` });
    setIsMonthYearDropdownOpen(false);
  };

  const hasFetchedPlayersRef = useRef(false);

  // Sync players from playerService if state.players is empty
  useEffect(() => {
    if (!organizationId) return;
    if (hasFetchedPlayersRef.current) return;
    if (!state.players || state.players.length === 0) {
      hasFetchedPlayersRef.current = true;
      playerService.getPlayers(organizationId, activeFormat).then(data => {
        const defaultMensalista = state?.defaultMensalistaVal || 50;
        const defaultDiarista = state?.defaultDiaristaVal || 20;

        const legacyList: LegacyPlayer[] = data.map(p => {
          const isGk = isGoalkeeper(p.position);
          const cat = (p.category || 'mensalista').toLowerCase().trim() as PlayerCategory;
          const isMen = cat === 'mensalista';
          const standardVal = isMen ? defaultMensalista : defaultDiarista;
          const val = isGk ? 0 : ((p.daily_value && p.daily_value > 0) ? p.daily_value : standardVal);

          return {
            id: p.id,
            name: p.name,
            nickname: p.nickname || '',
            position: (p.position || 'goleiro').toLowerCase() as any,
            category: isMen ? 'mensalista' : 'diarista',
            value: val,
            photo: p.photo_url || undefined,
            birth_date: p.birth_date,
            matches: 0,
            goals: 0,
            assists: 0,
            yellowCards: 0,
            blueCards: 0,
            redCards: 0,
          };
        });

        updateState({ players: legacyList });
      }).catch(err => {
        console.error('Erro ao sincronizar jogadores no Controle de Mensalidades:', err);
      });
    }
  }, [organizationId, activeFormat, updateState]);

  // Filter ONLY mensalistas who are NOT goalkeepers (goleiros possuem isenção automática permanente)
  const mensalistas = useMemo(() => {
    return (state.players || [])
      .filter(p => (p.category || '').toLowerCase().trim() === 'mensalista' && !isGoalkeeper(p.position))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  }, [state.players]);

  const monthMap = state.monthlyPaymentsByMonth[state.selectedMonth] || {};

  let totalPaid = 0;
  let countPaid = 0;
  let totalPend = 0;
  let countPend = 0;

  mensalistas.forEach(p => {
    const payment = monthMap[p.id];
    let isPaid = false;
    let paymentVal = p.value || state.defaultMensalistaVal || 50;

    if (typeof payment === 'object' && payment !== null) {
      isPaid = !!payment.paid;
      if (isPaid && payment.value !== undefined && payment.value > 0) {
        paymentVal = payment.value;
      }
    } else if (typeof payment === 'boolean') {
      isPaid = payment;
    }

    if (isPaid) {
      totalPaid += paymentVal;
      countPaid++;
    } else {
      totalPend += paymentVal;
      countPend++;
    }
  });

  const togglePayment = (playerId: string) => {
    const p = mensalistas.find(x => x.id === playerId);
    const playerFee = p?.value || state.defaultMensalistaVal || 50;
    const currentPayment = monthMap[playerId];
    
    let isCurrentlyPaid = false;
    if (typeof currentPayment === 'object' && currentPayment !== null) {
      isCurrentlyPaid = !!currentPayment.paid;
    } else if (typeof currentPayment === 'boolean') {
      isCurrentlyPaid = currentPayment;
    }

    const nextPayment = isCurrentlyPaid 
      ? false 
      : { paid: true, value: playerFee, date: new Date().toISOString() };

    updateState({
      monthlyPaymentsByMonth: {
        ...state.monthlyPaymentsByMonth,
        [state.selectedMonth]: {
          ...monthMap,
          [playerId]: nextPayment
        }
      }
    });
  };

  const formatBRL = (val: number) => `R$ ${val.toFixed(2).replace('.', ',')}`;

  return (
    <div className="space-y-5 pb-20">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Controle de Mensalidades</h1>
        <p className="text-xs text-slate-400">Controle individual e automático dos mensalistas cadastrados.</p>
      </div>

      {/* Seletor de Mês/Ano */}
      <div className={`flex justify-center relative ${isMonthYearDropdownOpen ? 'z-20' : 'z-10'}`}>
        <div 
          onClick={() => setIsMonthYearDropdownOpen(!isMonthYearDropdownOpen)}
          className="bg-dark-900 border border-white/10 rounded-2xl px-5 py-3 flex items-center justify-between w-full md:max-w-sm cursor-pointer hover:border-white/20 hover:bg-dark-800 transition shadow-lg"
        >
          <div className="flex items-center gap-2.5">
            <i className="fa-regular fa-calendar text-neon-cyan text-base"></i>
            <span className="font-bold text-white text-base tracking-wide capitalize">{currentMonth} {currentYear}</span>
          </div>
          <i className={`fa-solid fa-chevron-down text-slate-400 text-xs transition-transform ${isMonthYearDropdownOpen ? 'rotate-180' : ''}`}></i>
        </div>

        {isMonthYearDropdownOpen && (
          <>
            <div 
              className="fixed inset-0 z-10" 
              onClick={() => setIsMonthYearDropdownOpen(false)} 
            />
            <div className="absolute top-full mt-2 w-full md:max-w-sm bg-dark-950 border border-white/10 rounded-2xl shadow-2xl p-4 overflow-hidden z-20">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase mb-2 block">Mês</label>
                  <div className="max-h-48 overflow-y-auto custom-scrollbar pr-1 space-y-1">
                    {MESES.map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleSelectMonth(m)}
                        className={clsx(
                          "w-full text-left px-3 py-1.5 rounded-lg text-xs font-bold transition",
                          currentMonth === m ? 'bg-neon-cyan/20 text-neon-cyan' : 'text-slate-300 hover:bg-white/5'
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase mb-2 block">Ano</label>
                  <div className="max-h-48 overflow-y-auto custom-scrollbar pr-1 space-y-1">
                    {ANOS.map(y => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => handleSelectYear(y)}
                        className={clsx(
                          "w-full text-left px-3 py-1.5 rounded-lg text-xs font-bold transition",
                          currentYear === y ? 'bg-neon-cyan/20 text-neon-cyan' : 'text-slate-300 hover:bg-white/5'
                        )}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3">
        <div className="neon-card p-3.5 rounded-2xl border border-neon-green/40 bg-neon-green/5 shadow-[0_0_15px_rgba(0,230,118,0.1)]">
          <span className="text-[10px] font-black text-neon-green uppercase block tracking-wider">RECEBIDO ({currentMonth})</span>
          <p className="text-xl font-black text-white mt-0.5">{formatBRL(totalPaid)}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">{countPaid} {countPaid === 1 ? 'jogador' : 'jogadores'}</span>
        </div>

        <div className="neon-card p-3.5 rounded-2xl border border-neon-red/40 bg-neon-red/5 shadow-[0_0_15px_rgba(255,64,92,0.1)]">
          <span className="text-[10px] font-black text-neon-red uppercase block tracking-wider">PENDENTE ({currentMonth})</span>
          <p className="text-xl font-black text-neon-red mt-0.5">{formatBRL(totalPend)}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">{countPend} {countPend === 1 ? 'jogador' : 'jogadores'}</span>
        </div>
      </div>

      {/* Lista de Mensalistas */}
      {mensalistas.length === 0 ? (
        <div className="bg-dark-950 border border-white/10 rounded-2xl p-8 text-center mt-4">
          <div className="w-12 h-12 rounded-full bg-white/5 mx-auto flex items-center justify-center mb-3">
            <i className="fa-solid fa-users-slash text-slate-400 text-lg"></i>
          </div>
          <p className="text-white font-bold text-sm">Nenhum mensalista elegível para cobrança</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Cadastre jogadores de linha como mensalistas no menu <span className="text-neon-cyan font-bold">Jogadores</span>. Goleiros possuem isenção automática permanente (<span className="text-amber-400 font-bold">OFF / ISENTO</span>).
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {mensalistas.map(p => {
            const payment = monthMap[p.id];
            let isPaid = false;
            let displayVal = p.value || state.defaultMensalistaVal || 50;

            if (typeof payment === 'object' && payment !== null) {
              isPaid = !!payment.paid;
              if (isPaid && payment.value !== undefined && payment.value > 0) {
                displayVal = payment.value;
              }
            } else if (typeof payment === 'boolean') {
              isPaid = payment;
            }

            return (
              <div 
                key={p.id} 
                className="flex justify-between items-center bg-dark-950 p-3 rounded-2xl border border-white/5 text-xs transition hover:border-white/10"
              >
                <div className="flex items-center gap-3">
                  <img 
                    src={p.photo || DEFAULT_PLAYER_PHOTO} 
                    alt={p.name} 
                    className="w-10 h-10 rounded-full object-cover border border-white/10 shrink-0" 
                  />
                  <div>
                    <span className="font-bold text-white text-sm block leading-snug">{p.name}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-400">Posição:</span>
                      <span className={clsx("text-[9px] px-1.5 py-0.5 rounded font-black uppercase", getPositionBadgeStyle(p.position))}>
                        {p.position}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    type="button" 
                    onClick={() => togglePayment(p.id)} 
                    title={isPaid ? "Clique para marcar como Pendente" : "Clique para marcar como Pago"}
                    className={clsx(
                      "px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer transition flex items-center gap-1.5",
                      isPaid 
                        ? "bg-neon-green/20 text-neon-green border border-neon-green/60 shadow-[0_0_10px_rgba(0,230,118,0.2)] hover:bg-neon-green/30" 
                        : "bg-neon-red/20 text-neon-red border border-neon-red/60 shadow-[0_0_10px_rgba(255,64,92,0.2)] hover:bg-neon-red/30"
                    )}
                  >
                    <span>{formatBRL(displayVal)}</span>
                    <i className={clsx("fa-solid text-[10px]", isPaid ? "fa-check" : "fa-clock")}></i>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MonthlyPayments;
