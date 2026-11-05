import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';
import { Shield, Star, Crown, Check, Zap, ArrowRight, ArrowLeft, RefreshCw } from 'lucide-react';

const Onboarding: React.FC = () => {
  const [step, setStep] = useState<1 | 2>(1);
  const [teamName, setTeamName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { user, signOut } = useAuth();
  const { organizations, loading: orgLoading, refreshOrganizations } = useOrganization();
  const navigate = useNavigate();

  // Redireciona novo cadastro para o AuthCallback para centralizar a criação da organização
  useEffect(() => {
    if (orgLoading) return;
    
    // Se o usuário já possui alguma organização cadastrada, redireciona ao dashboard
    if (organizations.length > 0) {
      navigate('/dashboard', { replace: true });
      return;
    }

    const metadata = user?.user_metadata;
    const orgName = metadata?.organization_name;
    const plan = metadata?.selected_plan;

    // Se possui metadados de novo cadastro, redireciona para o AuthCallback
    if (orgName && orgName.trim() !== '' && (plan === 'basico' || plan === 'premium')) {
      console.log('[ONBOARDING REDIRECT] Novo cadastro detectado. Redirecionando para /auth/callback para processar.');
      navigate('/auth/callback', { replace: true });
    }
  }, [user, orgLoading, organizations, navigate]);

  // Se já possui organização cadastrada, redireciona direto
  if (!orgLoading && organizations.length > 0) {
    return <Navigate to="/dashboard" replace />;
  }

  // Tela de loading específica para o fluxo de auto-onboarding em background
  const hasAutoOnboardData = user?.user_metadata?.organization_name && 
    (user?.user_metadata?.selected_plan === 'basico' || user?.user_metadata?.selected_plan === 'premium');
    
  if (orgLoading || (loading && hasAutoOnboardData)) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3 text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-primary" />
          <div className="text-xs font-semibold text-slate-400">Configurando seu time...</div>
        </div>
      </div>
    );
  }

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setError('Por favor, informe o nome do seu time ou organização.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleCreateOrganization = async (selectedPlan: 'basico' | 'premium') => {
    if (loading) return;
    if (!teamName.trim()) {
      setStep(1);
      setError('Informe o nome do time antes de continuar.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Criar organização via RPC com o plano escolhido
      const { data: orgId, error: rpcError } = await supabase.rpc('create_organization', {
        org_name: teamName.trim(),
        org_plan: selectedPlan,
      });

      if (rpcError) throw rpcError;
      if (!orgId) throw new Error('Não foi possível obter o ID da nova organização.');

      // 2. Atualizar o contexto de organização e garantir que a nova organização seja ativada
      const updatedMemberships = await refreshOrganizations(orgId);

      if (updatedMemberships.length === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await refreshOrganizations(orgId);
      }

      // 3. Redirecionar para o dashboard com o contexto pronto
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      console.error('Erro ao criar organização:', err);
      setError(err?.message || 'Erro ao criar a organização. Tente novamente.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] flex flex-col justify-center items-center py-8 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden font-sans">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-yellow-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-2xl relative z-10">
        
        {/* Header com indicador de etapa */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 shadow-xl mb-4 text-primary">
            <Shield className="w-7 h-7" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            <span className="text-primary font-black">Etapa {step} de 2</span> • {step === 1 ? 'Seu Time' : 'Seu Plano'}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
            {step === 1 ? 'Vamos configurar seu FutCRM' : 'Escolha seu Plano'}
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-md mx-auto">
            {step === 1
              ? 'Primeiro, informe o nome do seu time ou racha.'
              : 'Ambos os planos incluem 7 dias de teste gratuito.'}
          </p>
        </div>

        {/* Mensagem de Erro */}
        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs sm:text-sm text-center flex items-center justify-center gap-2">
            <span>⚠️ {error}</span>
          </div>
        )}

        {/* ETAPA 1: NOME DO TIME */}
        {step === 1 && (
          <div className="bg-slate-950/90 border border-slate-900 p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-md max-w-md mx-auto">
            <form onSubmit={handleNextStep} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Nome do seu time / organização <span className="text-primary">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Ex: Tabelinha FC, Galera da Quarta, etc."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-sm text-white placeholder-slate-500 focus:border-primary focus:outline-none transition-colors"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>CONTINUAR</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 text-center border-t border-slate-900 pt-4">
              <button
                type="button"
                onClick={signOut}
                className="text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                Sair da conta
              </button>
            </div>
          </div>
        )}

        {/* ETAPA 2: ESCOLHER PLANO */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              
              {/* PLANO BÁSICO */}
              <div className="bg-slate-950/80 border border-slate-800 hover:border-blue-500/40 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 shadow-xl relative backdrop-blur-sm">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <Star className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full">
                      Essencial
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-white uppercase tracking-wide mb-1">
                    Plano Básico
                  </h3>

                  <div className="mt-2 mb-2 flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white">R$ 19,90</span>
                    <span className="text-slate-400 text-xs font-medium">/ mês</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-lg mb-4">
                    <Zap className="w-3 h-3" /> 7 dias grátis para testar
                  </div>

                  <ul className="text-xs text-slate-300 space-y-2.5 py-2 border-t border-slate-900">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>Gestão de jogadores (Mensalistas e Diaristas)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>Sorteio automático balanceado de times</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>Controle de presença e súmula de partidas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>Estatísticas básicas e histórico</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-900">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleCreateOrganization('basico')}
                    className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold py-3.5 px-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all text-xs uppercase tracking-wider shadow-lg cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Criando seu time...</span>
                      </>
                    ) : (
                      <span>ESCOLHER BÁSICO</span>
                    )}
                  </button>
                </div>
              </div>

              {/* PLANO PREMIUM */}
              <div className="bg-slate-950/90 border-2 border-yellow-500/40 hover:border-yellow-500/70 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 shadow-[0_0_30px_rgba(234,179,8,0.1)] relative backdrop-blur-sm">
                <div className="absolute -top-3 right-6 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                  Recomendado
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                      <Crown className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2.5 py-0.5 rounded-full">
                      Completo
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-white uppercase tracking-wide mb-1">
                    Plano Premium
                  </h3>

                  <div className="mt-2 mb-2 flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white">R$ 29,90</span>
                    <span className="text-slate-400 text-xs font-medium">/ mês</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-lg mb-4">
                    <Zap className="w-3 h-3" /> 7 dias grátis para testar
                  </div>

                  <ul className="text-xs text-slate-300 space-y-2.5 py-2 border-t border-slate-900">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                      <span className="font-semibold text-white">Todos os recursos do Plano Básico</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                      <span>Ranking geral com artilharia e assistências</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                      <span>Gestão Financeira completa (mensalidades e despesas)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                      <span>Mural de avisos e suporte prioritário</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-900">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleCreateOrganization('premium')}
                    className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 disabled:opacity-50 text-slate-950 font-black py-3.5 px-4 rounded-xl transition-all text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(234,179,8,0.2)] cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Criando seu time...</span>
                      </>
                    ) : (
                      <>
                        <Crown className="w-4 h-4" />
                        <span>ESCOLHER PREMIUM</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => setStep(1)}
                className="text-xs text-slate-400 hover:text-white transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Voltar para o nome do time
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={signOut}
                className="text-xs text-slate-500 hover:text-slate-300 transition cursor-pointer"
              >
                Sair da conta
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Onboarding;
