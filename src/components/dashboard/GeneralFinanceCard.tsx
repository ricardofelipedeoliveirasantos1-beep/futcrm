import React, { useMemo } from 'react';
import { useAppContext } from '../../store/AppContext';
import { BarChart3, CreditCard, TrendingUp } from 'lucide-react';
import { isGoalkeeper } from '../../utils/positionColors';

const MoneyStackIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="9" cy="7" rx="5.5" ry="2.2" fill="#FCD34D" stroke="#F59E0B" strokeWidth="0.8" />
    <path d="M3.5 7v2.2c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2V7" fill="#FBBF24" stroke="#F59E0B" strokeWidth="0.8" />
    <path d="M3.5 9.2v2.2c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2V9.2" fill="#F59E0B" stroke="#D97706" strokeWidth="0.8" />
    <ellipse cx="15" cy="12.5" rx="5.5" ry="2.2" fill="#FDE68A" stroke="#F59E0B" strokeWidth="0.8" />
    <path d="M9.5 12.5v2.2c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2v-2.2" fill="#FBBF24" stroke="#F59E0B" strokeWidth="0.8" />
    <path d="M9.5 14.7v2.2c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2v-2.2" fill="#F59E0B" stroke="#D97706" strokeWidth="0.8" />
  </svg>
);

const WalletNotesIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h11A2.5 2.5 0 0 1 19 7.5V9" />
    <rect x="3" y="8" width="18" height="11" rx="2.5" fill="currentColor" fillOpacity="0.12" />
    <path d="M16 13.5h3v2h-3a1 1 0 1 1 0-2Z" fill="currentColor" fillOpacity="0.28" />
    <path d="M7 5.5 9.5 3l2.5 2.5L9.5 8 7 5.5Z" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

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

    const allMensalistasTotal = Object.values(monthlyPayments).reduce((acc, monthMap) => {
      let monthSum = 0;
      players.forEach((p) => {
        if ((p.category || '').toLowerCase().trim() === 'mensalista') {
          const payment = monthMap && monthMap[p.id];
          if (payment) {
            if (typeof payment === 'object' && payment !== null) {
              if (payment.paid) monthSum += payment.value || p.value || defaultMenVal;
            } else if (payment === true) {
              monthSum += p.value || defaultMenVal;
            }
          }
        }
      });
      return acc + monthSum;
    }, 0);

    const allDiaristasTotal = history.reduce((acc, m) => {
      if (m.diaristaPayments) {
        Object.values(m.diaristaPayments).forEach((val: any) => {
          acc += parseFloat(val) || 0;
        });
      } else if (m.diaristasTotalValue) {
        acc += m.diaristasTotalValue;
      }
      return acc;
    }, 0);

    const totalRevenue = allMensalistasTotal + allDiaristasTotal;
    const totalExpenses = expensesList.reduce((acc, e) => acc + (e.value || 0), 0);

    const mensalistas = players.filter(
      (p) => (p.category || '').toLowerCase().trim() === 'mensalista' && !isGoalkeeper(p.position)
    );
    let mensalistasPaidMonth = 0;
    let pendingMonth = 0;

    mensalistas.forEach((p) => {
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

      if (isPaid) mensalistasPaidMonth += paymentVal;
      else pendingMonth += paymentVal;
    });

    const diaristasPaidMonth = history.reduce((acc, m) => {
      const mDate = (m.date || '').toLowerCase();
      const isCurrentMonth =
        mDate.includes(currentMonthName.toLowerCase()) || mDate.includes(selectedMonth.toLowerCase());
      if (isCurrentMonth) {
        if (m.diaristaPayments) {
          Object.values(m.diaristaPayments).forEach((val: any) => {
            acc += parseFloat(val) || 0;
          });
        } else if (m.diaristasTotalValue) {
          acc += m.diaristasTotalValue;
        }
      }
      return acc;
    }, 0);

    const receivedMonth = mensalistasPaidMonth + diaristasPaidMonth;
    const expensesMonth = expensesList
      .filter((e) => e.month === selectedMonth)
      .reduce((acc, e) => acc + (e.value || 0), 0);

    const netProfitMonth = receivedMonth - expensesMonth;
    const accumulatedNetBalance = totalRevenue - totalExpenses;
    const profitMargin = receivedMonth > 0 ? (netProfitMonth / receivedMonth) * 100 : 0;

    return {
      selectedMonth,
      totalRevenue,
      totalExpenses,
      receivedMonth,
      expensesMonth,
      pendingMonth,
      netProfitMonth,
      accumulatedNetBalance,
      profitMargin,
    };
  }, [state]);

  const formatBRL = (val: number) =>
    `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatPercent = (val: number) =>
    `${val.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

  const indicadores = [
    {
      label: 'Total Vendido',
      value: formatBRL(metrics.receivedMonth),
      detail: `Acumulado: ${formatBRL(metrics.totalRevenue)}`,
      Icon: WalletNotesIcon,
      iconClass: 'text-cyan-300',
      borderClass: 'border-cyan-400/50 shadow-[0_0_18px_rgba(34,211,238,0.12)]',
      valueClass: 'text-cyan-300',
    },
    {
      label: 'Lucro Líquido',
      value: formatBRL(metrics.netProfitMonth),
      detail: `Acumulado: ${formatBRL(metrics.accumulatedNetBalance)}`,
      Icon: TrendingUp,
      iconClass: 'text-emerald-300',
      borderClass: 'border-emerald-400/50 shadow-[0_0_18px_rgba(16,185,129,0.12)]',
      valueClass: 'text-emerald-300',
    },
    {
      label: 'Despesas',
      value: formatBRL(metrics.expensesMonth),
      detail: `Acumulado: ${formatBRL(metrics.totalExpenses)}`,
      Icon: CreditCard,
      iconClass: 'text-sky-300',
      borderClass: 'border-sky-400/50 shadow-[0_0_18px_rgba(56,189,248,0.12)]',
      valueClass: 'text-sky-300',
    },
    {
      label: 'Margem de Lucro',
      value: formatPercent(metrics.profitMargin),
      detail: `Pendências: ${formatBRL(metrics.pendingMonth)}`,
      Icon: BarChart3,
      iconClass: 'text-cyan-300',
      borderClass: 'border-cyan-400/50 shadow-[0_0_18px_rgba(34,211,238,0.12)]',
      valueClass: 'text-white',
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-cyan-400/60 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.10),transparent_35%),linear-gradient(180deg,#0b1118_0%,#080c12_100%)] p-4 md:p-5 shadow-[0_0_28px_rgba(34,211,238,0.18),inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <MoneyStackIcon className="h-7 w-7 shrink-0" />
          <h2 className="text-lg font-black uppercase tracking-[0.08em] text-white md:text-xl">
            Financeiro Geral
          </h2>
        </div>
        <span className="self-center rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-200 sm:self-auto">
          Período: {metrics.selectedMonth}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map(({ label, value, detail, Icon, iconClass, borderClass, valueClass }) => (
          <div
            key={label}
            className={`min-w-0 rounded-2xl border bg-[linear-gradient(180deg,rgba(17,34,58,0.95)_0%,rgba(8,14,24,0.98)_100%)] p-3.5 ${borderClass}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className={`shrink-0 ${iconClass}`}>
                <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <span className="text-right text-[10px] font-black uppercase tracking-wider text-slate-300">
                {label}
              </span>
            </div>
            <p className={`mt-3 truncate text-xl font-black tracking-tight sm:text-2xl ${valueClass}`}>
              {value}
            </p>
            <p className="mt-1 truncate text-[10px] font-semibold text-slate-400">{detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
