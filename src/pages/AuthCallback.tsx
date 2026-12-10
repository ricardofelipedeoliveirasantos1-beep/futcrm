import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';
import { AlertCircle, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { getAuthErrorMessage } from '../utils/authErrors';
import { isMatchFormat } from '../utils/gameFormat';

const AuthCallback: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'error' | 'no-session'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [phase, setPhase] = useState('Verificando a confirmação do e-mail...');

  const { refreshOrganizations } = useOrganization();
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const refreshRef = useRef(refreshOrganizations);
  refreshRef.current = refreshOrganizations;
  const runIdRef = useRef(0);

  useEffect(() => {
    const runId = ++runIdRef.current;
    let cancelled = false;
    const startedAt = performance.now();
    const isCurrent = () => !cancelled && runIdRef.current === runId;
    const update = (fn: () => void) => {
      if (isCurrent()) fn();
    };
    const log = (message: string) => {
      console.log(`[AUTH_CALLBACK][${runId}] ${message} (${(performance.now() - startedAt).toFixed(0)}ms)`);
    };

    const timeoutId = window.setTimeout(() => {
      update(() => {
        console.error('[AUTH_CALLBACK] Timeout durante a ativação da conta.');
        setErrorMessage('A ativação está demorando mais que o esperado. Verifique sua conexão e tente novamente.');
        setStatus('error');
      });
    }, 15000);

    const processCallback = async () => {
      try {
        update(() => setPhase('Trocando o link de confirmação por uma sessão...'));
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');

        if (code) {
          log('Código de confirmação detectado');
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            throw new Error(`Não foi possível processar o link de confirmação: ${exchangeError.message}`);
          }
          log('Sessão criada pelo código de confirmação');
        }

        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          throw new Error(`Falha ao ler a sessão: ${sessionError.message}`);
        }
        if (!sessionData.session) {
          update(() => setStatus('no-session'));
          return;
        }

        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError || !userData.user) {
          throw new Error(userError?.message || 'Não foi possível identificar o usuário autenticado.');
        }
        const user = userData.user;
        const confirmed = Boolean(user.email_confirmed_at) || Boolean(user.phone_confirmed_at);
        log(
          `Usuário ${user.id} · e-mail confirmado: ${Boolean(user.email_confirmed_at)} · celular confirmado: ${Boolean(user.phone_confirmed_at)}`
        );

        if (!confirmed) {
          throw new Error('Sua conta ainda não foi confirmada. Confirme o e-mail ou o celular e tente novamente.');
        }

        const metadata = user.user_metadata || {};
        const organizationName = typeof metadata.organization_name === 'string' ? metadata.organization_name : '';
        const rawPlan = metadata.selected_plan;
        const rawFormat = metadata.selected_game_format;
        if (rawPlan !== 'basico' && rawPlan !== 'premium') {
          throw new Error('Não foi possível identificar o plano selecionado. Volte à página de planos e tente novamente.');
        }
        if (!isMatchFormat(rawFormat)) {
          log('Modalidade não informada nos metadados; abrindo onboarding');
          update(() => navigate('/onboarding', { replace: true }));
          return;
        }

        update(() => setPhase('Verificando seus rachas...'));
        const { data: memberships, error: membersError } = await supabase
          .from('organization_members')
          .select('organization_id')
          .eq('user_id', user.id);

        if (membersError) {
          throw new Error(`Erro ao verificar rachas existentes: ${membersError.message}`);
        }

        if (memberships && memberships.length > 0) {
          log('Racha já existente; atualizando contexto');
          await refreshRef.current(memberships[0].organization_id);
          update(() => navigate('/dashboard', { replace: true }));
          return;
        }

        if (!organizationName.trim()) {
          log('Metadados do racha ausentes; abrindo onboarding manual');
          update(() => navigate('/onboarding', { replace: true }));
          return;
        }

        update(() => setPhase('Preparando seu racha...'));
        log('Criando organização via RPC');
        const { data: orgId, error: rpcError } = await supabase.rpc('create_organization', {
          org_name: organizationName.trim(),
          org_plan: 'premium',
          org_game_format: rawFormat,
        });

        if (rpcError) {
          throw new Error(`Erro ao criar o racha: ${rpcError.message}`);
        }
        if (!orgId) {
          throw new Error('A criação do racha não retornou um identificador.');
        }

        log('Organização criada; atualizando contexto');
        await refreshRef.current(orgId);
        update(() => navigate('/dashboard', { replace: true }));
        log('Redirecionamento para o dashboard concluído');
      } catch (err: any) {
        const rawMessage = err?.message || 'Não foi possível concluir a ativação.';
        console.error('[AUTH_CALLBACK] Falha na ativação:', err);
        if (!isCurrent()) return;

        const lowerMessage = rawMessage.toLowerCase();
        if (lowerMessage.includes('celular') || lowerMessage.includes('phone') || lowerMessage.includes('sms')) {
          log('Confirmação de celular pendente; redirecionando');
          navigate('/verify-phone', { replace: true });
          return;
        }

        if (lowerMessage.includes('duplicate') || lowerMessage.includes('unique') || lowerMessage.includes('já existe')) {
          log('Possível racha já criado; tentando recuperar o contexto');
          try {
            const updated = await refreshRef.current();
            if (updated.length > 0) {
              navigate('/dashboard', { replace: true });
              return;
            }
          } catch (refreshError) {
            console.error('[AUTH_CALLBACK] Falha ao recuperar contexto após duplicidade:', refreshError);
          }
        }

        const friendly = getAuthErrorMessage(err);
        const generic = 'Não foi possível concluir esta operação. Tente novamente.';
        setErrorMessage(friendly === generic ? rawMessage : friendly);
        setStatus('error');
      } finally {
        if (isCurrent()) window.clearTimeout(timeoutId);
      }
    };

    processCallback();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [navigate]);

  const handleSignOut = async () => {
    console.log('[AUTH_CALLBACK] Sainda da conta pelo botão de erro');
    await signOut();
    navigate('/login', { replace: true });
  };

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-[#050508] flex flex-col items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-950 border border-red-500/20 p-8 rounded-2xl text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold uppercase tracking-tight mb-3 text-red-400">Atenção</h2>
          <p className="text-sm text-slate-300 mb-6 leading-relaxed">{errorMessage}</p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setStatus('loading');
                setPhase('Tentando novamente...');
                window.location.reload();
              }}
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Tentar Novamente
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-full py-3 rounded-xl bg-transparent border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Abrir Painel
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-3 rounded-xl bg-transparent border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Voltar para o Login
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-3 rounded-xl bg-transparent border border-red-500/30 hover:bg-red-500/10 text-red-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              Sair da conta
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'no-session') {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-950 border border-slate-800 p-8 rounded-2xl text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400 mx-auto mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold uppercase tracking-tight mb-3 text-yellow-400">
            Sessão expirada ou inválida
          </h2>
          <p className="text-sm text-slate-300 mb-6 leading-relaxed">
            Nenhuma sessão ativa foi encontrada. Faça login novamente para continuar.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Fazer Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center p-6 text-white font-sans">
      <div className="flex flex-col items-center gap-4 text-center">
        <RefreshCw className="w-10 h-10 animate-spin text-primary" />
        <h2 className="text-lg font-bold uppercase tracking-wider">Ativando sua conta...</h2>
        <p className="text-xs text-slate-400 max-w-xs">{phase}</p>
        <p className="text-[10px] text-slate-600">Isso costuma levar apenas alguns segundos.</p>
      </div>
    </div>
  );
};

export default AuthCallback;
