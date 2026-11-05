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
  const rawMonth = state.selectedMonth || 'Outubro 2026';
  const parts = rawMonth.split(' ');
  const currentMonth = parts[0] || 'Outubro';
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
  }, [organizationId, activeFormat, updateState, state.players, state?.defaultMensalistaVal, state?.defaultDiaristaVal]);

  const allPlayers = state.players || [];
  const totalPlayersCount = allPlayers.length;

  // 1. Todos os mensalistas cadastrados
  const allMensalistas = useMemo(() => {
    return allPlayers.filter(p => (p.category || '').toLowerCase().trim() === 'mensalista');
  }, [allPlayers]);
  const totalMensalistasCadastrados = allMensalistas.length;

  // 2. Goleiros com isenção automática (OFF / ISENTO)
  const exemptGoalkeepers = useMemo(() => {
    return allMensalistas
      .filter(p => isGoalkeeper(p.position))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  }, [allMensalistas]);
  const exemptGoalkeepersCount = exemptGoalkeepers.length;

  // 3. Mensalistas cobrados (jogadores de linha)
  const mensalistasCobrados = useMemo(() => {
    return allMensalistas
      .filter(p => !isGoalkeeper(p.position))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  }, [allMensalistas]);
  const mensalistasCobradosCount = mensalistasCobrados.length;

  // 4. Diaristas cadastrados
  const diaristas = useMemo(() => {
    return allPlayers.filter(p => (p.category || '').toLowerCase().trim() === 'diarista');
  }, [allPlayers]);
  const diaristasCount = diaristas.length;

  const selectedKey = state.selectedMonth || 'Outubro 2026';
  const monthMap = (state.monthlyPaymentsByMonth && state.monthlyPaymentsByMonth[selectedKey]) 
    || (state.monthlyPaymentsByMonth && state.monthlyPaymentsByMonth[currentMonth]) 
    || {};

  let totalPaid = 0;
  let countPaid = 0;
  let totalPend = 0;
  let countPend = 0;

  mensalistasCobrados.forEach(p => {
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
    const p = mensalistasCobrados.find(x => x.id === playerId);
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
        [selectedKey]: {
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

      {/* Barra de Consistência e Auditoria da Base */}
      <div className="bg-[#0B101A] border border-white/10 rounded-2xl p-3.5 shadow-lg relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5 pb-2 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-neon-cyan shadow-[0_0_8px_rgba(0,217,255,0.8)]"></span>
            <span className="text-[11px] font-black uppercase tracking-wider text-white">
              Consistência da Base Financeira ({currentMonth})
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-bold">
            Total de Atletas: <strong className="text-white">{totalPlayersCount}</strong> ({totalMensalistasCadastrados} Mensalistas • {diaristasCount} Diaristas)
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {/* Mensalistas Cadastrados */}
          <div className="bg-white/5 rounded-xl p-2.5 border border-white/5 text-center">
            <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Cadastrados</span>
            <p className="text-lg font-black text-white mt-0.5">{totalMensalistasCadastrados}</p>
            <span className="text-[9px] text-slate-500 font-medium">Total de Mensalistas</span>
          </div>

          {/* Goleiros Isentos */}
          <div className="bg-amber-500/10 rounded-xl p-2.5 border border-amber-500/30 text-center shadow-[0_0_12px_rgba(245,158,11,0.08)]">
            <span className="text-[9px] font-black uppercase text-amber-400 block tracking-wider">Goleiros Isentos</span>
            <p className="text-lg font-black text-amber-400 mt-0.5">{exemptGoalkeepersCount}</p>
            <span className="text-[9px] text-amber-400/80 font-bold uppercase">OFF / ISENTO</span>
          </div>

          {/* Mensalistas Cobrados */}
          <div className="bg-neon-cyan/10 rounded-xl p-2.5 border border-neon-cyan/30 text-center shadow-[0_0_12px_rgba(0,217,255,0.08)]">
            <span className="text-[9px] font-black uppercase text-neon-cyan block tracking-wider">Cobrados</span>
            <p className="text-lg font-black text-neon-cyan mt-0.5">{mensalistasCobradosCount}</p>
            <span className="text-[9px] text-slate-400 font-medium">Jogadores de Linha</span>
          </div>
        </div>
      </div>

      {/* Indicadores Financeiros do Mês */}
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

      {/* Lista de Mensalistas Cobrados */}
      {mensalistasCobrados.length === 0 ? (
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
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Jogadores Elegíveis para Cobrança ({mensalistasCobradosCount})
            </span>
            <span className="text-[10px] text-slate-400">
              Valor padrão: {formatBRL(state.defaultMensalistaVal || 50)}/mês
            </span>
          </div>

          {mensalistasCobrados.map(p => {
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

      {/* Seção Informativa: Goleiros com Isenção Automática */}
      {exemptGoalkeepers.length > 0 && (
        <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <i className="fa-solid fa-shield-halved text-amber-400 text-sm"></i>
                Goleiros Cadastrados — Isenção Automática ({exemptGoalkeepersCount})
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Goleiros possuem isenção permanente de mensalidade por posição oficial e não geram pendência financeira.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 text-[9px] font-black uppercase tracking-wider shrink-0">
              OFF / ISENTO
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {exemptGoalkeepers.map(gk => (
              <div 
                key={gk.id} 
                className="flex items-center justify-between bg-dark-950 p-2.5 rounded-xl border border-amber-500/20 shadow-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img 
                    src={gk.photo || DEFAULT_PLAYER_PHOTO} 
                    alt={gk.name} 
                    className="w-8 h-8 rounded-full object-cover border border-amber-400/30 shrink-0" 
                  />
                  <div className="min-w-0">
                    <span className="font-bold text-white text-xs block truncate">{gk.name}</span>
                    <span className="text-[9px] text-amber-400 font-bold uppercase block">Goleiro</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[9px] text-slate-500 line-through block font-bold">R$ 50,00</span>
                  <span className="text-[10px] font-black text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/30">
                    R$ 0,00
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MonthlyPayments;
