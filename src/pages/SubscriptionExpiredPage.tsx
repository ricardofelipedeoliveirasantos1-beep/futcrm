import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useOrganization } from '../store/OrganizationContext';
import { ShieldOff, Crown, Star, ArrowRight, Check, Zap, RefreshCw, Sparkles, Terminal } from 'lucide-react';

const isDev =
  import.meta.env.DEV ||
  (typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

const SubscriptionExpiredPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentOrganization, organizations, updateCurrentOrganization, refreshOrganizations } = useOrganization();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'basico' | 'premium'>('premium');
  const [activatingTest, setActivatingTest] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isTrialExpired =
    currentOrganization?.subscription_status === 'expired' &&
    !currentOrganization?.subscription_ends_at;

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshOrganizations();
    setRefreshing(false);
    navigate('/dashboard');
  };

  const [loadingCheckout, setLoadingCheckout] = useState(false);

  const handleSubscribe = async (plan: 'basico' | 'premium') => {
    if (!currentOrganization) return;
    setLoadingCheckout(true);
    setError(null);
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.access_token) throw new Error('Não autenticado');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-session`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.session.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            organizationId: currentOrganization.id,
            plan
          })
        }
      );

      const data = await response.json();
      if (data.error) throw new Error(data.error);
      if (data.url) {
        window.location.assign(data.url);
      } else {
        throw new Error('URL de checkout não retornada');
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao iniciar checkout.');
    } finally {
      setLoadingCheckout(false);
    }
  };

  // Modo Teste Local (exclusivo para localhost/desenvolvimento)
  const handleActivateTestMode = async (event?: React.MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault();
    event?.stopPropagation();

    const targetOrgId =
      currentOrganization?.id ||
      localStorage.getItem('active_organization_id') ||
      organizations[0]?.organization_id;

    if (!targetOrgId) {
      setError('Organização não encontrada para ativação do teste.');
      return;
    }

    if (activatingTest) {
      return;
    }

    setActivatingTest(true);
    setError(null);

    try {
      // 1. Obter a sessão e access_token do Supabase no frontend
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        throw new Error('Sessão inválida ou expirada. Faça login novamente.');
      }

      // 2. Chamar o backend local /__dev/activate-test-mode
      const response = await fetch('/__dev/activate-test-mode', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          organizationId: targetOrgId,
          plan: selectedPlan,
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || `Erro ${response.status} ao ativar Modo Teste.`);
      }

      const updatedOrg = result.organization;
      if (!updatedOrg) {
        throw new Error('Nenhuma organização retornada pelo servidor de desenvolvimento.');
      }

      // 3. Validação local do trial retornado
      const trialEnd = updatedOrg.trial_ends_at
        ? new Date(updatedOrg.trial_ends_at).getTime()
        : 0;

      const trialIsValid =
        updatedOrg.subscription_status === 'trial' && trialEnd > Date.now();

      if (!trialIsValid) {
        throw new Error('Organização não retornou com trial ativo do servidor.');
      }

      // 4. Atualizar o contexto local imediatamente com a organização atualizada
      updateCurrentOrganization(updatedOrg);

      // 5. Sincronizar o contexto via banco
      await refreshOrganizations(targetOrgId);

      // 6. Navegar para o dashboard
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      console.error('[TEST MODE ERROR]', err);
      setError(err?.message || 'Não foi possível ativar o Modo Teste Local.');
      setActivatingTest(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden font-sans">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-red-500/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-2xl relative z-10">

        {/* Ícone */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shadow-[0_0_40px_rgba(239,68,68,0.15)]">
            <ShieldOff className="w-9 h-9 text-red-400" />
          </div>
        </div>

        {/* Título */}
        <h1 className="text-2xl sm:text-3xl font-black text-white text-center mb-2 uppercase tracking-tight">
          {isTrialExpired ? 'Período de Testes Encerrado' : 'Assinatura Expirada'}
        </h1>

        {/* Organização */}
        {currentOrganization && (
          <p className="text-center text-amber-300 mb-2 font-bold text-base sm:text-lg">
            {currentOrganization.name}
          </p>
        )}

        <p className="text-center text-slate-400 mb-8 text-xs sm:text-sm leading-relaxed max-w-lg mx-auto">
          {isTrialExpired
            ? 'Seu período de teste gratuito de 7 dias chegou ao fim. Todos os seus dados continuam 100% seguros e preservados.'
            : 'Sua assinatura expirou. Todos os seus dados continuam seguros e prontos para serem reativados.'}
          {' '}Escolha um dos planos oficiais abaixo para restabelecer o acesso:
        </p>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs sm:text-sm text-center flex items-center justify-center gap-2">
            <span>⚠️ {error}</span>
          </div>
        )}

        {/* Planos Oficiais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6">

          {/* Plano Básico */}
          <div
            onClick={() => setSelectedPlan('basico')}
            className={`bg-slate-950 border rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-300 shadow-lg cursor-pointer ${
              selectedPlan === 'basico'
                ? 'border-blue-500 ring-2 ring-blue-500/30'
                : 'border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <Star className="w-5 h-5 text-blue-400" />
                </div>
                {selectedPlan === 'basico' && (
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                    Selecionado
                  </span>
                )}
              </div>

              <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">
                Plano Básico
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white mb-1">
                R$ 19,90<span className="text-xs font-normal text-slate-500"> / mês</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded mb-4">
                <Zap className="w-3 h-3" /> 7 dias grátis para testar
              </div>

              <ul className="text-xs text-slate-300 space-y-2 py-2 border-t border-slate-900">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Gestão de mensalistas e diaristas</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Sorteio automático e súmula</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Estatísticas básicas de jogos</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingCheckout}
              onClick={(e) => {
                e.stopPropagation();
                handleSubscribe('basico');
              }}
              className="mt-6 w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-wait"
            >
              {loadingCheckout && selectedPlan === 'basico' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5 text-blue-400" />
              )}
              <span>{loadingCheckout && selectedPlan === 'basico' ? 'AGUARDE...' : 'ASSINAR BÁSICO'}</span>
            </button>
          </div>

          {/* Plano Premium */}
          <div
            onClick={() => setSelectedPlan('premium')}
            className={`bg-slate-950 border-2 rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-300 shadow-[0_0_20px_rgba(234,179,8,0.1)] relative cursor-pointer ${
              selectedPlan === 'premium'
                ? 'border-yellow-500 ring-2 ring-yellow-500/30'
                : 'border-yellow-500/30 hover:border-yellow-500/60'
            }`}
          >
            <div className="absolute top-3 right-3 text-[9px] font-black text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 rounded-full px-2.5 py-0.5 uppercase tracking-wider">
              Recomendado
            </div>

            <div>
              <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center mb-3">
                <Crown className="w-5 h-5 text-yellow-400" />
              </div>
              <div className="text-xs font-bold text-yellow-400 uppercase tracking-wider mb-1">
                Plano Premium
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white mb-1">
                R$ 29,90<span className="text-xs font-normal text-slate-500"> / mês</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded mb-4">
                <Zap className="w-3 h-3" /> 7 dias grátis para testar
              </div>

              <ul className="text-xs text-slate-300 space-y-2 py-2 border-t border-slate-900">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  <span className="font-semibold text-white">Todos os recursos do Básico</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  <span>Ranking geral com estatísticas completas</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  <span>Gestão Financeira (Mensalidades e Despesas)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  <span>Mural de Avisos e Suporte Prioritário</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingCheckout}
              onClick={(e) => {
                e.stopPropagation();
                handleSubscribe('premium');
              }}
              className="mt-6 w-full py-3 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-wait"
            >
              {loadingCheckout && selectedPlan === 'premium' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Crown className="w-3.5 h-3.5" />
              )}
              <span>{loadingCheckout && selectedPlan === 'premium' ? 'AGUARDE...' : 'ASSINAR PREMIUM'}</span>
            </button>
          </div>

        </div>

        {/* PAINEL DE MODO TESTE LOCAL (Apenas em localhost / DEV) */}
        {isDev && (
          <div className="mb-6 p-5 rounded-2xl bg-purple-950/20 border border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.1)] relative">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-black uppercase tracking-wider text-purple-300">
                  Modo Teste Local (Ambiente de Desenvolvimento)
                </span>
              </div>
              <span className="text-[10px] text-purple-400/70 font-mono bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                localhost only
              </span>
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Ativa o <strong className="text-white">Trial Real de 7 dias</strong> no Supabase para o plano selecionado (<strong className="text-purple-300 uppercase">{selectedPlan}</strong>), liberando o Dashboard sem pagamento real.
            </p>

            <button
              type="button"
              onClick={handleActivateTestMode}
              disabled={activatingTest}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(168,85,247,0.25)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2">
                {activatingTest ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-yellow-300" />
                )}
                <span>
                  {activatingTest
                    ? 'Ativando Trial de Teste...'
                    : `ENTRAR EM MODO TESTE (${selectedPlan.toUpperCase()})`}
                </span>
              </span>
            </button>
          </div>
        )}

        {/* Aviso de dados preservados */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-3.5 sm:p-4 mb-6 text-center">
          <p className="text-xs text-slate-400 leading-relaxed">
            ✅ Seus <span className="text-white font-semibold">jogadores, partidas, financeiro e estatísticas</span> estão 100% preservados e serão reabilitados imediatamente após a assinatura.
          </p>
        </div>

        {/* Já renovou? */}
        <div className="text-center">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-xs sm:text-sm text-slate-500 hover:text-slate-300 transition-colors underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {refreshing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <span>Já renovou o plano? Clique aqui para atualizar</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default SubscriptionExpiredPage;
