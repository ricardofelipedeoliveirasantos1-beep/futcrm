import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';
import { Shield, Crown, Check, Zap, ArrowRight, RefreshCw, Lock } from 'lucide-react';
import { GAME_FORMAT_OPTIONS, isMatchFormat } from '../utils/gameFormat';
import type { MatchFormat } from '../types';

const STEP_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Seu Time',
  2: 'Modalidade',
  3: 'Seu Plano',
};

const Onboarding: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [teamName, setTeamName] = useState('');
  const [gameFormat, setGameFormat] = useState<MatchFormat | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { user, signOut } = useAuth();
  const { organizations, loading: orgLoading, refreshOrganizations } = useOrganization();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const metadata = user.user_metadata || {};
    if (typeof metadata.organization_name === 'string' && metadata.organization_name.trim() !== '') {
      setTeamName((prev) => prev || metadata.organization_name);
    }
    if (isMatchFormat(metadata.selected_game_format)) {
      setGameFormat((prev) => prev ?? metadata.selected_game_format);
    }
  }, [user]);

  useEffect(() => {
    if (orgLoading) return;
    if (organizations.length > 0) { navigate('/dashboard', { replace: true }); return; }
    const metadata = user?.user_metadata;
    const orgName = metadata?.organization_name;
    const plan = metadata?.selected_plan;
    const format = metadata?.selected_game_format;
    if (
      orgName && orgName.trim() !== '' &&
      (plan === 'basico' || plan === 'premium') &&
      isMatchFormat(format)
    ) {
      navigate('/auth/callback', { replace: true });
    }
  }, [user, orgLoading, organizations, navigate]);

  if (!orgLoading && organizations.length > 0) return <Navigate to="/dashboard" replace />;

  const hasAutoOnboardData = Boolean(user?.user_metadata?.organization_name) &&
    (user?.user_metadata?.selected_plan === 'basico' || user?.user_metadata?.selected_plan === 'premium') &&
    isMatchFormat(user?.user_metadata?.selected_game_format);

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

  const handleNameNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) { setError('Por favor, informe o nome do seu time ou organização.'); return; }
    setError(null);
    setStep(2);
  };

  const handleFormatNext = () => {
    if (!gameFormat) { setError('Selecione a modalidade de futebol do seu racha.'); return; }
    setError(null);
    setStep(3);
  };

  const handleCreateOrganization = async () => {
    if (loading) return;
    if (!teamName.trim()) { setStep(1); setError('Informe o nome do time antes de continuar.'); return; }
    if (!gameFormat) { setStep(2); setError('Selecione a modalidade de futebol do seu racha.'); return; }
    setLoading(true);
    setError(null);
    try {
      const { data: orgId, error: rpcError } = await supabase.rpc('create_organization', {
        org_name: teamName.trim(),
        org_plan: 'premium',
        org_game_format: gameFormat,
      });
      if (rpcError) throw rpcError;
      if (!orgId) throw new Error('Não foi possível obter o ID da nova organização.');
      const updatedMemberships = await refreshOrganizations(orgId);
      if (updatedMemberships.length === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await refreshOrganizations(orgId);
      }
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      console.error('Erro ao criar organização:', err);
      setError(err?.message || 'Erro ao criar a organização. Tente novamente.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] flex flex-col justify-center items-center py-8 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden font-sans">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-yellow-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="w-full max-w-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 shadow-xl mb-4 text-primary">
            <Shield className="w-7 h-7" />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            <span className="text-primary font-black">Etapa {step} de 3</span> • {STEP_LABELS[step]}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
            {step === 1 && 'Vamos configurar seu FutCRM'}
            {step === 2 && 'Escolha a modalidade do racha'}
            {step === 3 && 'Ative seu Plano Premium'}
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-md mx-auto">
            {step === 1 && 'Primeiro, informe o nome do seu time ou racha.'}
            {step === 2 && 'A modalidade é única, permanente e vale para todo o sistema do racha.'}
            {step === 3 && 'Plano único com 7 dias grátis para testar.'}
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs sm:text-sm text-center">{error}</div>
        )}

        {step === 1 && (
          <div className="bg-slate-950/90 border border-slate-900 p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-md max-w-md mx-auto">
            <form onSubmit={handleNameNext} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Nome do seu time / organização <span className="text-primary">*</span></label>
                <input type="text" required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Ex: Tabelinha FC, Galera da Quarta, etc." className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-sm text-white placeholder-slate-500 focus:border-primary focus:outline-none transition-colors" autoFocus />
              </div>
              <button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 cursor-pointer">
                <span>CONTINUAR</span><ArrowRight className="w-4 h-4" />
              </button>
            </form>
            <div className="mt-6 text-center border-t border-slate-900 pt-4">
              <button type="button" onClick={signOut} className="text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">Sair da conta</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="max-w-lg mx-auto space-y-5">
            <div className="bg-slate-950/90 border border-slate-900 p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-md">
              <div className="space-y-3">
                {GAME_FORMAT_OPTIONS.map((opt) => {
                  const selected = gameFormat === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setGameFormat(opt.id); setError(null); }}
                      className={`w-full p-4 rounded-2xl border text-left transition-all ${
                        selected
                          ? 'border-primary bg-primary/10 ring-2 ring-primary/40'
                          : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-base font-black uppercase tracking-wider ${selected ? 'text-primary' : 'text-white'}`}>{opt.title}</span>
                        {selected && <Check className="w-5 h-5 text-primary" />}
                      </div>
                      <p className="text-xs text-slate-300 font-medium mt-1">{opt.subtitle}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{opt.playersPerTeam}</p>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2 text-[11px] text-amber-200">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Esta escolha é permanente. Depois de criar o racha, a modalidade não pode ser alterada.</span>
              </div>
              <button type="button" onClick={handleFormatNext} className="mt-5 w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 cursor-pointer">
                <span>CONTINUAR</span><ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between px-1">
              <button type="button" onClick={() => { setError(null); setStep(1); }} className="text-xs text-slate-400 hover:text-white transition cursor-pointer">← Voltar para o nome do time</button>
              <button type="button" onClick={signOut} className="text-xs text-slate-500 hover:text-slate-300 transition cursor-pointer">Sair da conta</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 max-w-lg mx-auto">
            <div className="bg-slate-950/90 border-2 border-yellow-500/40 rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 shadow-[0_0_30px_rgba(234,179,8,0.1)] relative backdrop-blur-sm">
              <div className="absolute -top-3 right-6 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-md">Plano Único</div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400"><Crown className="w-5 h-5" /></div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2.5 py-0.5 rounded-full">Completo</span>
                </div>
                <h3 className="text-lg font-black text-white uppercase tracking-wide mb-1">Plano Premium</h3>
                <div className="mt-2 mb-2 flex items-baseline gap-1">
                  <span className="text-3xl font-black text-white">R$ 49,99</span>
                  <span className="text-slate-400 text-xs font-medium">/ mês</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-3">Equivale a apenas 1 mensalidade de jogador para gerenciar todo o racha.</p>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-lg mb-4">
                  <Zap className="w-3 h-3" /> 7 dias grátis para testar
                </div>
                <div className="mb-4 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-[11px] text-slate-300">
                  Modalidade selecionada: <strong className="text-white uppercase">{gameFormat}</strong>
                </div>
                <ul className="text-xs text-slate-300 space-y-2.5 py-2 border-t border-slate-900">
                  {['Gestão Financeira Completa', 'Controle de Mensalistas e Diaristas', 'Sorteio Inteligente de Times', 'Estatísticas Gerais e Histórico de Partidas', 'Jogadores Ilimitados'].map((item) => (
                    <li key={item} className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-yellow-400 shrink-0" /><span>{item}</span></li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-900">
                <button type="button" disabled={loading} onClick={handleCreateOrganization} className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 disabled:opacity-50 text-slate-950 font-black py-3.5 px-4 rounded-xl transition-all text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(234,179,8,0.2)] cursor-pointer flex items-center justify-center gap-2">
                  {loading ? (<><RefreshCw className="w-3.5 h-3.5 animate-spin" /><span>Criando seu time...</span></>) : (<><Crown className="w-4 h-4" /><span>ATIVAR PREMIUM (7 DIAS GRÁTIS)</span></>)}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <button type="button" disabled={loading} onClick={() => { setError(null); setStep(2); }} className="text-xs text-slate-400 hover:text-white transition cursor-pointer disabled:opacity-50">← Voltar para a modalidade</button>
              <button type="button" disabled={loading} onClick={signOut} className="text-xs text-slate-500 hover:text-slate-300 transition cursor-pointer">Sair da conta</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
