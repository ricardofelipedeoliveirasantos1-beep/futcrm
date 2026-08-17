import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';

const SaasLanding: React.FC = () => {
  const { updateState } = useAppContext();
  const [showPlans, setShowPlans] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = () => {
    if (email) {
      updateState({ tenantId: email, isLoggedIn: true });
    } else {
      alert("Digite um email para entrar!");
    }
  };

  const handleRegister = (plan: string) => {
    alert(`Redirecionando para checkout do plano: ${plan}...\n(Mockado para simulação)`);
    updateState({
      tenantId: `novo_usuario_${Date.now()}`,
      isLoggedIn: true,
      saasPlan: plan,
    });
  };

  if (showPlans) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-4 z-50 bg-dark-950 absolute inset-0 overflow-y-auto">
        <div className="text-center mb-8 mt-10">
          <h2 className="text-3xl font-black text-white uppercase tracking-wider">Escolha seu Plano</h2>
          <p className="text-slate-400 text-sm mt-2">Planos flexíveis para times de todos os tamanhos.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full pb-10">
          {/* PLANO FREE */}
          <div className="neon-card p-6 rounded-3xl space-y-4 border border-white/10 relative">
            <h3 className="text-xl font-black text-white uppercase">Plano Amador</h3>
            <p className="text-3xl font-black text-white">Grátis <span className="text-sm font-normal text-slate-400">/ sempre</span></p>
            <ul className="text-sm text-slate-300 space-y-2 py-4">
              <li><i className="fa-solid fa-check text-neon-green mr-2"></i> Até 20 jogadores</li>
              <li><i className="fa-solid fa-check text-neon-green mr-2"></i> Sorteio de times (Fut5)</li>
              <li><i className="fa-solid fa-check text-neon-green mr-2"></i> Estatísticas básicas</li>
            </ul>
            <button type="button" onClick={() => handleRegister('free')} className="w-full bg-dark-800 text-white font-bold py-3 rounded-xl border border-white/20 hover:bg-white/10 transition cursor-pointer">
              COMEÇAR GRÁTIS
            </button>
          </div>
          
          {/* PLANO PRO */}
          <div className="neon-card p-6 rounded-3xl space-y-4 border border-neon-green/50 relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-neon-green text-dark-950 text-[10px] font-black px-2 py-1 rounded uppercase">Mais Popular</div>
            <h3 className="text-xl font-black text-neon-green uppercase">Plano Pro</h3>
            <p className="text-3xl font-black text-white">R$ 29,90 <span className="text-sm font-normal text-slate-400">/ mês</span></p>
            <ul className="text-sm text-slate-300 space-y-2 py-4">
              <li><i className="fa-solid fa-check text-neon-green mr-2"></i> Jogadores Ilimitados</li>
              <li><i className="fa-solid fa-check text-neon-green mr-2"></i> Sorteios Fut5, Fut7 e Fut11</li>
              <li><i className="fa-solid fa-check text-neon-green mr-2"></i> Gestão Financeira Completa</li>
              <li><i className="fa-solid fa-check text-neon-green mr-2"></i> Ranking e Histórico</li>
            </ul>
            <button type="button" onClick={() => handleRegister('pro')} className="w-full bg-dark-800 text-neon-green font-black py-3 rounded-xl neon-btn-green transition cursor-pointer">
              ASSINAR PRO
            </button>
          </div>
        </div>
        
        <button type="button" onClick={() => setShowPlans(false)} className="text-slate-400 text-sm hover:text-white transition cursor-pointer mb-10">
          <i className="fa-solid fa-arrow-left"></i> Voltar para o Login
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center p-4 z-50 bg-dark-950 absolute inset-0">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-black text-white uppercase tracking-wider mb-2">CRM<span className="text-neon-cyan">FUT</span> <span className="text-neon-green">SaaS</span></h1>
        <p className="text-slate-400 text-sm">A plataforma definitiva para organizar seu futebol.</p>
      </div>
      
      <div className="w-full max-w-md neon-card p-6 rounded-3xl space-y-6">
        <h2 className="text-xl font-bold text-center uppercase tracking-wider">Acessar Conta</h2>
        
        <div className="space-y-4">
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold">Email</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com" 
              className="w-full bg-dark-900 border border-white/10 rounded-xl p-3 text-white focus:border-neon-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold">Senha</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" 
              className="w-full bg-dark-900 border border-white/10 rounded-xl p-3 text-white focus:border-neon-cyan focus:outline-none"
            />
          </div>
          <button type="button" onClick={handleLogin} className="w-full bg-dark-800 text-neon-cyan font-black py-3.5 rounded-xl neon-btn-cyan uppercase tracking-wider transition cursor-pointer">
            ENTRAR
          </button>
        </div>
        
        <div className="text-center border-t border-white/10 pt-4">
          <p className="text-xs text-slate-400 mb-3">Ainda não tem uma conta?</p>
          <button type="button" onClick={() => setShowPlans(true)} className="text-neon-green font-bold text-xs uppercase hover:underline transition cursor-pointer">
            Ver Planos e Cadastrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaasLanding;
