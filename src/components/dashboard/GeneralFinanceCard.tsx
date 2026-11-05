import React, { useMemo } from 'react';
import { useAppContext } from '../../store/AppContext';
import { Wallet, Coins, Receipt, CalendarCheck, TrendingUp, AlertTriangle, BarChart3 } from 'lucide-react';
import clsx from 'clsx';
import { isGoalkeeper } from '../../utils/positionColors';

export const GeneralFinanceCard: React.FC = () => {
  const { state } = useAppContext();

  const metrics = useMemo(() => {
    const selectedMonth = state?.selectedMonth || 'Agosto';
    const parts = selectedMonth.split(' ');
    const currentMonthName = parts[0] || selectedMonth;

    const players = state?.players || [];
    const monthlyPayments = state?.monthlyPaymentsByMonth || {};
    const currentMonthData = monthlyPayments[selectedMonth] || {};
    const expensesList = state?.expensesList || [];
    const history = state?.history || [];

    const defaultMenVal = state?.defaultMensalistaVal || 50;

    // 1. Arrecadação Total (Acumulada de todos os tempos):
    // Mensalistas pagos em todos os meses registrados
    const allMensalistasTotal = Object.values(monthlyPayments).reduce((acc, monthMap) => {
      let monthSum = 0;
      players.forEach(p => {
        if ((p.category || '').toLowerCase().trim() === 'mensalista') {
          const payment = monthMap && monthMap[p.id];
          if (payment) {
            if (typeof payment === 'object' && payment !== null) {
              if (payment.paid) monthSum += (payment.value || p.value || defaultMenVal);
            } else if (payment === true) {
              monthSum += (p.value || defaultMenVal);
            }
          }
        }
      });
      return acc + monthSum;
    }, 0);

    // Diaristas arrecadados em todas as partidas do histórico
    const allDiaristasTotal = history.reduce((acc, m) => {
      if (m.diaristaPayments) {
        Object.values(m.diaristaPayments).forEach((val: any) => {
          acc += (parseFloat(val) || 0);
        });
      } else if (m.diaristasTotalValue) {
        acc += m.diaristasTotalValue;
      }
      return acc;
    }, 0);

    const totalRevenue = allMensalistasTotal + allDiaristasTotal;

    // 2. Despesas Totais (Todas as despesas cadastradas no sistema)
    const totalExpenses = expensesList.reduce((acc, e) => acc + (e.value || 0), 0);

    // 3. Recebido no mês de referência e Pendências
    const mensalistas = players.filter(p => (p.category || '').toLowerCase().trim() === 'mensalista' && !isGoalkeeper(p.position));
    let mensalistasPaidMonth = 0;
    let pendingMonth = 0;

    mensalistas.forEach(p => {
      const payment = currentMonthData[p.id];
      let isPaid = false;
      let paymentVal = p.value || defaultMenVal;

      if (typeof payment === 'object' && payment !== null) {
        isPaid = !!payment.paid;
        if (isPaid && payment.value !== undefined && payment.value > 0) {
          paymentVal = payment.value;
        }
      } else if (typeof payment === 'boolean') {
        isPaid = payment;
      }

      if (isPaid) {
        mensalistasPaidMonth += paymentVal;
      } else {
        pendingMonth += paymentVal;
      }
    });

    const diaristasPaidMonth = history.reduce((acc, m) => {
      const mDate = (m.date || '').toLowerCase();
      const isCurrentMonth = mDate.includes(currentMonthName.toLowerCase()) || 
                             mDate.includes(selectedMonth.toLowerCase());
      if (isCurrentMonth) {
        if (m.diaristaPayments) {
          Object.values(m.diaristaPayments).forEach((val: any) => {
            acc += (parseFloat(val) || 0);
          });
        } else if (m.diaristasTotalValue) {
          acc += m.diaristasTotalValue;
        }
      }
      return acc;
    }, 0);

    const receivedMonth = mensalistasPaidMonth + diaristasPaidMonth;

    // 4. Despesas (mês de referência)
    const expensesMonth = expensesList
      .filter(e => e.month === selectedMonth)
      .reduce((acc, e) => acc + (e.value || 0), 0);

    // 6. Saldo Líquido Acumulado
    const accumulatedNetBalance = totalRevenue - totalExpenses;

    return {
      totalRevenue,
      totalExpenses,
      receivedMonth,
      expensesMonth,
      pendingMonth,
      accumulatedNetBalance
    };
  }, [state]);

  const formatBRL = (val: number) => {
    return `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const isNetPositive = metrics.accumulatedNetBalance >= 0;

  return (
    <div className="bg-[#0B101A] border border-[#00D9FF] rounded-3xl p-4 sm:p-5 shadow-[0_0_20px_rgba(0,217,255,0.22)] relative overflow-hidden">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-4 sm:mb-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#00D9FF]/10 border border-[#00D9FF]/40 flex items-center justify-center text-[#00D9FF] shadow-[0_0_12px_rgba(0,217,255,0.3)] shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-wider uppercase leading-tight">
              FINANCEIRO GERAL
            </h2>
            <p className="text-xs text-[#A1A1AA] font-medium mt-0.5">
              Resumo financeiro do sistema
            </p>
          </div>
        </div>

        {/* Ícone de gráfico decorativo à direita */}
        <div className="w-9 h-9 rounded-xl bg-[#00D9FF]/10 border border-[#00D9FF]/30 flex items-center justify-center text-[#00D9FF] shadow-[0_0_8px_rgba(0,217,255,0.2)] shrink-0">
          <BarChart3 className="w-4 h-4" />
        </div>
      </div>

      {/* Grade de Indicadores (2 Colunas x 3 Linhas) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {/* Card 1 — Arrecadação Total (Verde) */}
        <div className="rounded-2xl p-3 sm:p-3.5 border border-[#00E676]/40 bg-gradient-to-br from-[#00E676]/10 via-[#0B101A] to-[#08090D] shadow-[0_0_14px_rgba(0,230,118,0.12)] flex items-center justify-between relative overflow-hidden group">
          <div className="shrink-0 mr-2">
            <Coins className="w-7 h-7 sm:w-8 sm:h-8 text-[#00E676] drop-shadow-[0_0_8px_rgba(0,230,118,0.5)]" />
          </div>
          <div className="flex flex-col items-end justify-center min-w-0 flex-1 text-right">
            <span className="text-white/90 text-[10px] sm:text-xs font-semibold tracking-tight truncate w-full">
              Arrecadação Total
            </span>
            <span className="text-[#00E676] text-xs sm:text-sm md:text-base font-black tracking-tight mt-0.5 truncate w-full">
              {formatBRL(metrics.totalRevenue)}
            </span>
          </div>
        </div>

        {/* Card 2 — Despesas Totais (Vermelho) */}
        <div className="rounded-2xl p-3 sm:p-3.5 border border-[#FF405C]/40 bg-gradient-to-br from-[#FF405C]/10 via-[#0B101A] to-[#08090D] shadow-[0_0_14px_rgba(255,64,92,0.12)] flex items-center justify-between relative overflow-hidden group">
          <div className="shrink-0 mr-2">
            <Receipt className="w-7 h-7 sm:w-8 sm:h-8 text-[#FF405C] drop-shadow-[0_0_8px_rgba(255,64,92,0.5)]" />
          </div>
          <div className="flex flex-col items-end justify-center min-w-0 flex-1 text-right">
            <span className="text-white/90 text-[10px] sm:text-xs font-semibold tracking-tight truncate w-full">
              Despesas Totais
            </span>
            <span className="text-[#FF405C] text-xs sm:text-sm md:text-base font-black tracking-tight mt-0.5 truncate w-full">
              {formatBRL(metrics.totalExpenses)}
            </span>
          </div>
        </div>

        {/* Card 3 — Recebido no mês (Verde) */}
        <div className="rounded-2xl p-3 sm:p-3.5 border border-[#00E676]/40 bg-gradient-to-br from-[#00E676]/10 via-[#0B101A] to-[#08090D] shadow-[0_0_14px_rgba(0,230,118,0.12)] flex items-center justify-between relative overflow-hidden group">
          <div className="shrink-0 mr-2">
            <CalendarCheck className="w-7 h-7 sm:w-8 sm:h-8 text-[#00E676] drop-shadow-[0_0_8px_rgba(0,230,118,0.5)]" />
          </div>
          <div className="flex flex-col items-end justify-center min-w-0 flex-1 text-right">
            <span className="text-white/90 text-[10px] sm:text-xs font-semibold tracking-tight truncate w-full">
              Recebido no mês
            </span>
            <span className="text-[#00E676] text-xs sm:text-sm md:text-base font-black tracking-tight mt-0.5 truncate w-full">
              {formatBRL(metrics.receivedMonth)}
            </span>
          </div>
        </div>

        {/* Card 4 — Despesas (mês) (Vermelho) */}
        <div className="rounded-2xl p-3 sm:p-3.5 border border-[#FF405C]/40 bg-gradient-to-br from-[#FF405C]/10 via-[#0B101A] to-[#08090D] shadow-[0_0_14px_rgba(255,64,92,0.12)] flex items-center justify-between relative overflow-hidden group">
          <div className="shrink-0 mr-2">
            <TrendingUp className="w-7 h-7 sm:w-8 sm:h-8 text-[#FF405C] drop-shadow-[0_0_8px_rgba(255,64,92,0.5)]" />
          </div>
          <div className="flex flex-col items-end justify-center min-w-0 flex-1 text-right">
            <span className="text-white/90 text-[10px] sm:text-xs font-semibold tracking-tight truncate w-full">
              Despesas (mês)
            </span>
            <span className="text-[#FF405C] text-xs sm:text-sm md:text-base font-black tracking-tight mt-0.5 truncate w-full">
              {formatBRL(metrics.expensesMonth)}
            </span>
          </div>
        </div>

        {/* Card 5 — Pendências (mês) (Vermelho) */}
        <div className="rounded-2xl p-3 sm:p-3.5 border border-[#FF405C]/40 bg-gradient-to-br from-[#FF405C]/10 via-[#0B101A] to-[#08090D] shadow-[0_0_14px_rgba(255,64,92,0.12)] flex items-center justify-between relative overflow-hidden group">
          <div className="shrink-0 mr-2">
            <AlertTriangle className="w-7 h-7 sm:w-8 sm:h-8 text-[#FF405C] drop-shadow-[0_0_8px_rgba(255,64,92,0.5)]" />
          </div>
          <div className="flex flex-col items-end justify-center min-w-0 flex-1 text-right">
            <span className="text-white/90 text-[10px] sm:text-xs font-semibold tracking-tight truncate w-full">
              Pendências (mês)
            </span>
            <span className="text-[#FF405C] text-xs sm:text-sm md:text-base font-black tracking-tight mt-0.5 truncate w-full">
              {formatBRL(metrics.pendingMonth)}
            </span>
          </div>
        </div>

        {/* Card 6 — Saldo Líquido Acumulado (Verde se positivo, Vermelho se negativo) */}
        <div className={clsx(
          "rounded-2xl p-3 sm:p-3.5 border flex items-center justify-between relative overflow-hidden group",
          isNetPositive
            ? "border-[#00E676]/40 bg-gradient-to-br from-[#00E676]/10 via-[#0B101A] to-[#08090D] shadow-[0_0_14px_rgba(0,230,118,0.12)]"
            : "border-[#FF405C]/40 bg-gradient-to-br from-[#FF405C]/10 via-[#0B101A] to-[#08090D] shadow-[0_0_14px_rgba(255,64,92,0.12)]"
        )}>
          <div className="shrink-0 mr-2">
            <Wallet className={clsx(
              "w-7 h-7 sm:w-8 sm:h-8",
              isNetPositive 
                ? "text-[#00E676] drop-shadow-[0_0_8px_rgba(0,230,118,0.5)]" 
                : "text-[#FF405C] drop-shadow-[0_0_8px_rgba(255,64,92,0.5)]"
            )} />
          </div>
          <div className="flex flex-col items-end justify-center min-w-0 flex-1 text-right">
            <span className="text-white/90 text-[10px] sm:text-xs font-semibold tracking-tight truncate w-full">
              Saldo Líquido Acumulado
            </span>
            <span className={clsx(
              "text-xs sm:text-sm md:text-base font-black tracking-tight mt-0.5 truncate w-full",
              isNetPositive ? "text-[#00E676]" : "text-[#FF405C]"
            )}>
              {formatBRL(metrics.accumulatedNetBalance)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
