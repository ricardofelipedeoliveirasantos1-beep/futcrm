import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';


const Finance: React.FC = () => {
  const { state, updateState } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('Aluguel Quadra');
  const [amount, setAmount] = useState('');

  const mensalistas = state.players.filter(p => p.category === 'mensalista');
  const monthMap = state.monthlyPaymentsByMonth[state.selectedMonth] || {};

  let mensalistasPaid = 0;
  mensalistas.forEach(p => {
    if (monthMap[p.id]) mensalistasPaid += (p.value || 60);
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
    setDesc('');
    setAmount('');
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider">Financeiro Geral</h1>
          <p className="text-xs text-slate-400">Visão financeira e controle de caixa.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-dark-800 text-neon-red font-bold text-xs px-3.5 py-2 rounded-xl border border-neon-red/60 hover:bg-neon-red/20 transition flex items-center gap-1.5 cursor-pointer"
        >
          <i className="fa-solid fa-receipt"></i> NOVA DESPESA
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="neon-card p-3.5 rounded-2xl border border-white/10">
          <span className="text-[9px] text-slate-400 font-black uppercase block">Mensalistas Pagos</span>
          <p className="text-base font-black text-neon-green">{formatBRL(mensalistasPaid)}</p>
        </div>

        <div className="neon-card p-3.5 rounded-2xl border border-white/10">
          <span className="text-[9px] text-slate-400 font-black uppercase block">Diaristas Pagos</span>
          <p className="text-base font-black text-neon-orange">{formatBRL(diaristasPaid)}</p>
        </div>

        <div className="neon-card p-3.5 rounded-2xl border border-white/10">
          <span className="text-[9px] text-slate-400 font-black uppercase block">Despesas Mês</span>
          <p className="text-base font-black text-neon-red">{formatBRL(expensesMonth)}</p>
        </div>

        <div className="neon-card p-3.5 rounded-2xl border border-neon-cyan/40 bg-neon-cyan/5">
          <span className="text-[9px] text-neon-cyan font-black uppercase block">Caixa Atual</span>
          <p className="text-base font-black text-white">{formatBRL(caixaAtual)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* RESUMO DO ANO */}
        <div className="neon-card p-4 rounded-2xl border border-white/10 space-y-3">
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
        <div className="neon-card p-4 rounded-2xl border border-neon-red/30 space-y-3">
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
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-dark-900 border border-white/10 w-full max-w-sm rounded-3xl shadow-2xl flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-3xl">
              <h3 className="font-black text-neon-red uppercase tracking-wider flex items-center gap-2">
                <i className="fa-solid fa-receipt"></i> Lançar Despesa
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center transition">
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Categoria da Despesa</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)} 
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-red mt-1 appearance-none"
                >
                  <option value="Aluguel Quadra">Aluguel Quadra</option>
                  <option value="Arbitragem">Arbitragem</option>
                  <option value="Materiais (Bolas/Coletes)">Materiais (Bolas/Coletes)</option>
                  <option value="Churrasco/Confraternização">Churrasco/Confraternização</option>
                  <option value="Premiações/Troféus">Premiações/Troféus</option>
                  <option value="Outros">Outros</option>
                </select>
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
              <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-dark-800 text-slate-300 hover:bg-dark-700 transition">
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
