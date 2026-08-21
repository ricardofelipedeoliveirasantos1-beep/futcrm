import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAppContext } from '../store/AppContext';
import { Check, Star, Crown, ArrowLeft, Shield, Sparkles, Zap, Lock } from 'lucide-react';

const SaasLanding: React.FC = () => {
  const { updateState } = useAppContext();
  const navigate = useNavigate();
  const [showPlans, setShowPlans] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = () => {
    if (email) {
      updateState({ tenantId: email, isLoggedIn: true });
      navigate('/login');
    } else {
      alert('Digite um e-mail para entrar!');
    }
  };

  const handleRegister = (plan: 'basico' | 'premium') => {
    const planName = plan === 'basico' ? 'BÁSICO (R$ 19,90/mês)' : 'PREMIUM (R$ 29,90/mês)';
    alert(
      `[Simulação de Desenvolvimento]\nRedirecionando para checkout do plano: ${planName}\n\nPeríodo inicial: 7 dias grátis para testar.\nEm produção, este fluxo conecta ao gateway de pagamentos.`
    );
    updateState({
      tenantId: `novo_usuario_${Date.now()}`,
      isLoggedIn: true,
      saasPlan: plan,
    });
    navigate('/register');
  };

  if (showPlans) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#050508] relative overflow-y-auto">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-72 h-72 bg-yellow-500/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="text-center mb-8 mt-6 relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Planos Oficiais FutCRM
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white uppercase tracking-tight">
            Escolha o Plano Ideal para seu Racha
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-2">
            Todos os planos contam com <span className="text-white font-semibold">7 dias grátis para testar</span> sem compromisso.
          </p>
        </div>

        {/* Plan Cards Container: Desktop Side by Side, Mobile Stacked */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full pb-10 relative z-10">
          
          {/* PLANO BÁSICO */}
          <div className="bg-slate-950/80 border border-slate-800/80 hover:border-blue-500/40 rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 shadow-xl relative backdrop-blur-sm group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Star className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full">
                  Essencial
                </span>
              </div>

              <h3 className="text-xl font-black text-white uppercase tracking-wide mb-1">
                Plano Básico
              </h3>

              <div className="mt-3 mb-2 flex items-baseline gap-1">
                <span className="text-3xl sm:text-4xl font-black text-white">R$ 19,90</span>
                <span className="text-slate-400 text-sm font-medium">/ mês</span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg mb-6">
                <Zap className="w-3.5 h-3.5" /> 7 dias grátis para testar
              </div>

              <ul className="text-xs sm:text-sm text-slate-300 space-y-3 py-2 border-t border-slate-900">
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Gestão de jogadores (Mensalistas e Diaristas)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Sorteio automático e balanceamento de times</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Controle de presença e súmula de partidas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Estatísticas básicas e histórico de jogos</span>
                </li>
                <li className="flex items-center gap-2.5 text-slate-500">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Módulo financeiro avançado indisponível</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-900">
              <button
                type="button"
                onClick={() => handleRegister('basico')}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 px-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all text-xs uppercase tracking-wider shadow-lg cursor-pointer flex items-center justify-center gap-2"
              >
                ASSINAR BÁSICO
              </button>
            </div>
          </div>

          {/* PLANO PREMIUM */}
          <div className="bg-slate-950/90 border-2 border-yellow-500/40 hover:border-yellow-500/70 rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 shadow-[0_0_30px_rgba(234,179,8,0.1)] relative backdrop-blur-sm group">
            <div className="absolute -top-3 right-6 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
              Recomendado
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                  <Crown className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1 rounded-full">
                  Completo
                </span>
              </div>

              <h3 className="text-xl font-black text-white uppercase tracking-wide mb-1">
                Plano Premium
              </h3>

              <div className="mt-3 mb-2 flex items-baseline gap-1">
                <span className="text-3xl sm:text-4xl font-black text-white">R$ 29,90</span>
                <span className="text-slate-400 text-sm font-medium">/ mês</span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg mb-6">
                <Zap className="w-3.5 h-3.5" /> 7 dias grátis para testar
              </div>

              <ul className="text-xs sm:text-sm text-slate-300 space-y-3 py-2 border-t border-slate-900">
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span className="font-semibold text-white">Todos os recursos do Plano Básico</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Ranking geral com artilharia e assistências</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Gestão Financeira completa (mensalidades e despesas)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Mural de avisos e notificações oficiais</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>Suporte prioritário via Chamada do ADM</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-900">
              <button
                type="button"
                onClick={() => handleRegister('premium')}
                className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-slate-950 font-black py-3.5 px-4 rounded-xl transition-all text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(234,179,8,0.2)] hover:shadow-[0_0_25px_rgba(234,179,8,0.35)] cursor-pointer flex items-center justify-center gap-2"
              >
                <Crown className="w-4 h-4" /> ASSINAR PREMIUM
              </button>
            </div>
          </div>

        </div>

        <button
          type="button"
          onClick={() => setShowPlans(false)}
          className="text-slate-400 text-xs sm:text-sm hover:text-white transition flex items-center gap-2 cursor-pointer mb-8 relative z-10"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para o Acesso
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-[#050508] relative overflow-hidden font-sans">
      {/* Glow Effects */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 bg-primary/10 rounded-full blur-[130px] pointer-events-none" />

      <div className="text-center mb-8 relative z-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 shadow-xl mb-4 text-primary">
          <Shield className="w-7 h-7" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-wider mb-2">
          Fut<span className="text-primary">CRM</span>
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm max-w-sm mx-auto">
          A plataforma definitiva para gerenciar seu futebol, rachas e peladas.
        </p>
      </div>

      <div className="w-full max-w-md bg-slate-950 border border-slate-900 p-6 sm:p-8 rounded-3xl space-y-6 shadow-2xl relative z-10 backdrop-blur-md">
        <h2 className="text-lg font-bold text-center text-white uppercase tracking-wider">
          Acessar Plataforma
        </h2>

        <div className="space-y-4">
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block mb-1.5">
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-primary focus:outline-none transition-colors"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block mb-1.5">
              Senha
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={handleLogin}
              className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-primary/20 transition-all cursor-pointer"
            >
              ENTRAR
            </button>
            <Link
              to="/register"
              className="w-full text-center py-3 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/60 hover:bg-slate-900 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Criar Nova Conta
            </Link>
          </div>
        </div>

        <div className="text-center border-t border-slate-900 pt-4">
          <p className="text-xs text-slate-400 mb-2">Deseja conhecer nossos planos?</p>
          <button
            type="button"
            onClick={() => setShowPlans(true)}
            className="text-primary font-bold text-xs uppercase hover:underline transition cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
          >
            <Crown className="w-3.5 h-3.5 text-yellow-500" /> Ver Planos & 7 Dias Grátis
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaasLanding;
