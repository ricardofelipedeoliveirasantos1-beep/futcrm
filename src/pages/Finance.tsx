import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import { isGoalkeeper } from '../utils/positionColors';

const DESPESA_CATEGORIAS = [
  'Aluguel de campo',
  'Árbitro',
  'Goleiro',
  'Água',
  'Bola',
  'Material',
  'Outros'
];

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const ANOS = ['2026', '2027', '2028', '2029', '2030'];

const Finance: React.FC = () => {
  const { state, updateState } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMonthYearDropdownOpen, setIsMonthYearDropdownOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('Aluguel de campo');
  const [amount, setAmount] = useState('');

  const parts = (state.selectedMonth || 'Agosto').split(' ');
  const currentMonth = parts[0];
  const currentYear = parts[1] || '2026';

  const handleSelectMonth = (m: string) => {
    updateState({ selectedMonth: `${m} ${currentYear}` });
  };

  const handleSelectYear = (y: string) => {
    updateState({ selectedMonth: `${currentMonth} ${y}` });
  };

  const mensalistas = (state.players || []).filter(p => (p.category || '').toLowerCase().trim() === 'mensalista' && !isGoalkeeper(p.position));
  const monthMap = state.monthlyPaymentsByMonth[state.selectedMonth] || {};

  let mensalistasPaid = 0;
  mensalistas.forEach(p => {
    const payment = monthMap[p.id];
    if (payment) {
      if (typeof payment === 'object' && payment !== null) {
        if (payment.paid) {
          mensalistasPaid += (payment.value || p.value || state.defaultMensalistaVal || 50);
        }
      } else if (payment === true) {
        mensalistasPaid += (p.value || state.defaultMensalistaVal || 50);
      }
    }
  });

  let diaristasPaid = 0;
  state.history.forEach(m => {
    // Basic diaristas implementation, assuming diaristaPayments was saved in history
    if (m.diaristaPayments) {
      Object.values(m.diaristaPayments).forEach((val: any) => diaristasPaid += parseFloat(val) || 0);
    }
  });

  let expensesMonth = 0;
  let totalYearExpenses = 0;
  (state.expensesList || []).forEach(e => {
    totalYearExpenses += e.value;
    if (e.month === state.selectedMonth) expensesMonth += e.value;
  });

  const totalReceivedMonth = mensalistasPaid + diaristasPaid;
  const caixaAtual = totalReceivedMonth - expensesMonth;

  const formatBRL = (val: number) => `R$ ${val.toFixed(2).replace('.', ',')}`;

  const handleSaveExpense = () => {
    const val = parseFloat(amount);
    if (!val || val <= 0) return alert('Informe um valor válido.');

    const newExpense = {
      id: 'exp_' + Date.now(),
      description: desc || category,
      category,
      value: val,
      paid: true,
      month: state.selectedMonth,
      date: new Date().toLocaleDateString('pt-BR')
    };

    updateState({
      expensesList: [newExpense, ...state.expensesList]
    });

    setIsModalOpen(false);
    setIsDropdownOpen(false);
    setDesc('');
    setCategory('Aluguel de campo');
    setAmount('');
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight">Financeiro</h1>
        <p className="text-sm text-slate-400 mt-1">Balanço geral de arrecadação e gastos.</p>
      </div>

      {/* Seletor de Mês/Ano */}
      <div className={`flex justify-center relative ${isMonthYearDropdownOpen ? 'z-20' : 'z-10'}`}>
        <div 
          onClick={() => setIsMonthYearDropdownOpen(!isMonthYearDropdownOpen)}
          className="bg-dark-900 border border-white/10 rounded-2xl px-6 py-4 flex items-center justify-between w-full md:max-w-sm cursor-pointer hover:border-white/20 hover:bg-dark-800 transition shadow-lg"
        >
          <i className="fa-regular fa-calendar text-slate-400 text-lg"></i>
          <span className="font-bold text-white text-lg tracking-wide capitalize">{currentMonth} {currentYear}</span>
          <i className={`fa-solid fa-chevron-down text-slate-400 transition-transform ${isMonthYearDropdownOpen ? 'rotate-180' : ''}`}></i>
        </div>

        {isMonthYearDropdownOpen && (
          <>
            {/* Backdrop transparente para fechar ao clicar fora */}
            <div 
              className="fixed inset-0 z-10" 
              onClick={() => setIsMonthYearDropdownOpen(false)} 
            />
            <div className="absolute top-full mt-2 w-full md:max-w-sm bg-dark-950 border border-white/10 rounded-2xl shadow-2xl p-4 overflow-hidden z-20">
              <div className="grid grid-cols-2 gap-4">
                {/* Mês */}
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase mb-2 block">Mês</label>
                  <div className="max-h-48 overflow-y-auto custom-scrollbar pr-1 space-y-1">
                    {MESES.map(m => (
                      <button
                        key={m}
                        onClick={() => handleSelectMonth(m)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-bold transition ${currentMonth === m ? 'bg-neon-red/20 text-neon-red' : 'text-slate-300 hover:bg-white/5'}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ano */}
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase mb-2 block">Ano</label>
                  <div className="max-h-48 overflow-y-auto custom-scrollbar pr-1 space-y-1">
                    {ANOS.map(a => (
                      <button
                        key={a}
                        onClick={() => handleSelectYear(a)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-bold transition ${currentYear === a ? 'bg-neon-red/20 text-neon-red' : 'text-slate-300 hover:bg-white/5'}`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              <button 
                onClick={() => setIsMonthYearDropdownOpen(false)}
                className="mt-4 w-full bg-dark-800 text-white font-bold text-xs uppercase py-3 rounded-xl hover:bg-dark-700 transition"
              >
                Confirmar
              </button>
            </div>
          </>
        )}
      </div>

      {/* Grid Principal de Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        
        {/* Card 1 - Mensalidades Recebidas */}
        <div className="neon-card p-4 rounded-2xl border border-neon-green/30 bg-dark-900 flex flex-col justify-center shadow-lg">
          <span className="text-[9px] text-slate-400 font-black uppercase flex items-center gap-1.5 mb-2">
            <i className="fa-solid fa-money-bill-wave text-neon-green/80"></i> Mensalidades Recebidas
          </span>
          <p className="text-xl md:text-2xl font-black text-neon-green">{formatBRL(mensalistasPaid)}</p>
        </div>

        {/* Card 2 e 4 - Diaristas (ocupa 2 linhas no mobile para encaixar o layout) */}
        <div className="row-span-2 neon-card p-4 rounded-2xl border border-neon-orange/50 bg-dark-900 flex flex-col justify-between shadow-lg">
          <div className="mb-4">
            <span className="text-[10px] text-slate-400 font-black uppercase block mb-1.5">Diaristas Arrecadados</span>
            <span className="text-[10px] text-slate-400 block">Último racha: 4 diaristas</span>
            <span className="text-[10px] text-neon-orange font-bold block mt-0.5">R$ 79,98 no último racha</span>
          </div>
          
          <div className="mt-auto pt-4 border-t border-white/5">
            <span className="text-[9px] text-slate-400 font-black uppercase block mb-1">Total no Mês</span>
            <p className="text-xl md:text-2xl font-black text-neon-orange">{formatBRL(diaristasPaid)}</p>
          </div>
        </div>

        {/* Card 3 - Total de Entradas */}
        <div className="neon-card p-4 rounded-2xl border border-purple-500/40 bg-dark-900 flex flex-col justify-center shadow-lg">
          <span className="text-[9px] text-slate-400 font-black uppercase flex items-center gap-1.5 mb-2">
            <i className="fa-solid fa-arrow-down text-purple-400/80"></i> Total de Entradas
          </span>
          <p className="text-xl md:text-2xl font-black text-purple-400">{formatBRL(totalReceivedMonth)}</p>
        </div>

        {/* Card 5 - Despesas */}
        <div className="neon-card p-4 rounded-2xl border border-neon-red/30 bg-dark-900 flex flex-col justify-center shadow-lg">
          <span className="text-[9px] text-slate-400 font-black uppercase flex items-center gap-1.5 mb-2">
            <i className="fa-solid fa-arrow-up text-neon-red/80"></i> Despesas
          </span>
          <p className="text-xl md:text-2xl font-black text-neon-red">{formatBRL(expensesMonth)}</p>
        </div>

        {/* Card 6 - Saldo Líquido */}
        <div className="neon-card p-4 rounded-2xl border border-neon-green/50 bg-neon-green/5 flex flex-col justify-center shadow-lg">
          <span className="text-[9px] text-slate-400 font-black uppercase flex items-center gap-1.5 mb-2">
            <i className="fa-solid fa-wallet text-neon-green/80"></i> Saldo Líquido
          </span>
          <p className="text-xl md:text-2xl font-black text-neon-green">{formatBRL(caixaAtual)}</p>
        </div>

      </div>

      {/* Botão de Ação Principal */}
      <div className="pt-2">
        <button 
          onClick={() => setIsModalOpen(true)}
          className="w-full md:max-w-md mx-auto flex justify-center items-center gap-2 bg-[#FF2B5E] hover:bg-[#ff144d] text-white font-black uppercase tracking-wider text-sm px-6 py-4 rounded-2xl shadow-[0_4px_20px_rgba(255,43,94,0.3)] transition transform active:scale-95"
        >
          <i className="fa-solid fa-plus text-lg"></i> Adicionar gasto
        </button>
      </div>

      {/* Seção Extra Mantida para não perder funcionalidade (Resumo Anual e Lista de Despesas) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        {/* RESUMO DO ANO */}
        <div className="neon-card p-4 rounded-2xl border border-white/10 space-y-3 bg-dark-900">
          <h2 className="text-xs font-black text-white uppercase tracking-wider border-b border-white/10 pb-2">
            <i className="fa-solid fa-calendar-days text-slate-400 mr-2"></i> Resumo Anual
          </h2>
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-400">Total Arrecadado</span>
            <span className="text-sm font-black text-neon-green">{formatBRL(totalReceivedMonth)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-400">Total Despesas</span>
            <span className="text-sm font-black text-neon-red">{formatBRL(totalYearExpenses)}</span>
          </div>
        </div>

        {/* LISTA DE DESPESAS */}
        <div className="neon-card p-4 rounded-2xl border border-neon-red/30 space-y-3 bg-dark-900">
          <div className="flex justify-between items-center border-b border-white/10 pb-2">
            <h2 className="text-xs font-black text-white uppercase tracking-wider">
              <i className="fa-solid fa-receipt text-neon-red mr-2"></i> Lista de Despesas (Mês)
            </h2>
          </div>
          
          <div className="space-y-2.5 max-h-48 overflow-y-auto custom-scrollbar pr-1">
            {state.expensesList.length === 0 ? (
              <p className="text-slate-500 italic text-center py-2 text-xs">Nenhuma despesa registrada.</p>
            ) : (
              state.expensesList.filter(e => e.month === state.selectedMonth).map(e => (
                <div key={e.id} className="flex justify-between items-center bg-dark-950 p-2.5 rounded-xl border border-white/5">
                  <div>
                    <span className="font-bold text-white block text-sm">{e.description}</span>
                    <span className="text-[10px] text-slate-400">{e.category} • {e.date}</span>
                  </div>
                  <span className="font-black text-neon-red">{formatBRL(e.value)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-dark-900 border border-white/10 w-full max-w-sm rounded-3xl shadow-2xl flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-3xl">
              <h3 className="font-black text-neon-red uppercase tracking-wider flex items-center gap-2">
                <i className="fa-solid fa-receipt"></i> Lançar Despesa
              </h3>
              <button onClick={() => { setIsModalOpen(false); setIsDropdownOpen(false); }} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center transition">
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="relative">
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1 block mb-1">Categoria da Despesa</label>
                <div 
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white flex justify-between items-center cursor-pointer hover:border-neon-red/50 transition"
                >
                  <span>{category}</span>
                  <i className={`fa-solid fa-chevron-down text-slate-400 text-xs transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}></i>
                </div>
                
                {isDropdownOpen && (
                  <div className="absolute z-[60] top-full left-0 right-0 mt-1 bg-dark-950 border border-white/10 rounded-xl shadow-xl overflow-hidden max-h-44 overflow-y-auto custom-scrollbar">
                    {DESPESA_CATEGORIAS.map((cat) => (
                      <div 
                        key={cat}
                        onClick={() => {
                          setCategory(cat);
                          setIsDropdownOpen(false);
                        }}
                        className={`px-3 py-2.5 text-sm cursor-pointer hover:bg-white/5 transition ${category === cat ? 'text-neon-red font-bold bg-white/5' : 'text-slate-300'}`}
                      >
                        {cat}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Descrição (Opcional)</label>
                <input 
                  type="text" 
                  value={desc} 
                  onChange={(e) => setDesc(e.target.value)} 
                  placeholder="Detalhes..." 
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-red mt-1"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Valor (R$)</label>
                <input 
                  type="number" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  placeholder="0.00" 
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-red mt-1"
                />
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-dark-950 rounded-b-3xl flex gap-3">
              <button onClick={() => { setIsModalOpen(false); setIsDropdownOpen(false); }} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-dark-800 text-slate-300 hover:bg-dark-700 transition">
                Cancelar
              </button>
              <button onClick={handleSaveExpense} className="flex-1 py-3 rounded-xl font-black text-xs uppercase text-slate-950 bg-neon-red shadow-[0_0_15px_rgba(255,0,85,0.4)] hover:bg-red-500 transition">
                Salvar Despesa
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Finance;
