import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useOrganization } from '../store/OrganizationContext';
import { RefreshCw, AlertCircle, ShieldAlert } from 'lucide-react';
import { getAuthErrorMessage } from '../utils/authErrors';
const AuthCallback: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'error' | 'no-session'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { refreshOrganizations } = useOrganization();
  const navigate = useNavigate();
  const processingRef = useRef(false);

  useEffect(() => {
    if (processingRef.current) return;
    processingRef.current = true;

    let isMounted = true;

    const timeoutId = setTimeout(() => {
      if (isMounted) {
        setErrorMessage('Está demorando mais que o esperado. Tente novamente ou abra o painel.');
        setStatus('error');
      }
    }, 5000);

    const processCallback = async () => {
      const startTime = performance.now();
      console.log(`[CALLBACK] início - ${startTime.toFixed(0)}ms`);
      try {
        // 1. Verificar se há um código na URL para trocar por sessão (Fluxo PKCE do Supabase)
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        
        if (code) {
          console.log('[CALLBACK] Código detectado na URL. Trocando por sessão...');
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            throw new Error('Falha ao processar o código de autenticação: ' + exchangeError.message);
          }
        }

        // 2. Obter a sessão atual
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          throw new Error('Falha ao autenticar sessão: ' + sessionError.message);
        }

        if (!session) {
          if (isMounted) {
            setStatus('no-session');
          }
          return;
        }
        
        console.log(`[CALLBACK] sessão pronta — ${(performance.now() - startTime).toFixed(0)}ms`);

        // 2. Obter dados do usuário validados da API
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          throw new Error(userError?.message || 'Usuário não encontrado na sessão.');
        }

        const metadata = user.user_metadata;
        const organizationName = metadata?.organization_name;
        const rawPlan = metadata?.selected_plan;

        // Validar plano strictly sem fallback
        if (rawPlan !== 'basico' && rawPlan !== 'premium') {
          throw new Error('Não foi possível identificar o plano selecionado. Volte à página de planos e tente novamente.');
        }
        const selectedPlan: 'basico' | 'premium' = rawPlan;

        // 3. Verificar de forma IDEMPOTENTE se o usuário já possui alguma organização
        const { data: memberships, error: memError } = await supabase
          .from('organization_members')
          .select('organization_id')
          .eq('user_id', user.id);

        if (memError) {
          throw new Error('Erro ao verificar organizações existentes: ' + memError.message);
        }

        if (memberships && memberships.length > 0) {
          console.log(`[CALLBACK] membership pronta — ${(performance.now() - startTime).toFixed(0)}ms. Usuário já possui organização.`);
          // Recarregar o context e ir direto para o dashboard
          await refreshOrganizations(memberships[0].organization_id);
          console.log(`[CALLBACK] contexto pronto — ${(performance.now() - startTime).toFixed(0)}ms`);
          clearTimeout(timeoutId);
          navigate('/dashboard', { replace: true });
          console.log(`[CALLBACK] navigate executado — ${(performance.now() - startTime).toFixed(0)}ms`);
          return;
        }

        // 4. Verificar se e-mail e telefone estão confirmados para novos usuários
        if (!user.email_confirmed_at) {
          throw new Error('Confirme seu e-mail antes de prosseguir.');
        }

        if (!user.phone_confirmed_at) {
          console.log('[CALLBACK] Telefone não confirmado. Redirecionando para verificação de celular.');
          clearTimeout(timeoutId);
          navigate('/verify-phone', { replace: true });
          return;
        }

        // 5. Caso não possua organização, verificar se temos os metadados para criar
        if (!organizationName || !organizationName.trim()) {
          console.warn('[CALLBACK] Metadados da organização ausentes. Redirecionando para onboarding manual.');
          clearTimeout(timeoutId);
          navigate('/onboarding', { replace: true });
          return;
        }

        console.log('[CALLBACK] Criando organização automática:', organizationName, selectedPlan);
        
        // 5. Chamar a RPC para criar a organização no banco
        const { data: orgId, error: rpcError } = await supabase.rpc('create_organization', {
          org_name: organizationName.trim(),
          org_plan: selectedPlan,
        });

        if (rpcError) {
          throw new Error('Erro ao criar organização de racha: ' + rpcError.message);
        }

        if (!orgId) {
          throw new Error('ID da organização não foi retornado pelo servidor.');
        }
        
        console.log(`[CALLBACK] organização pronta — ${(performance.now() - startTime).toFixed(0)}ms`);

        // 6. Atualizar os contextos do aplicativo com a nova organização
        await refreshOrganizations(orgId);
        console.log(`[CALLBACK] contexto pronto — ${(performance.now() - startTime).toFixed(0)}ms`);

        // 7. Navegar para o Dashboard
        clearTimeout(timeoutId);
        navigate('/dashboard', { replace: true });
        console.log(`[CALLBACK] navigate executado — ${(performance.now() - startTime).toFixed(0)}ms`);
      } catch (err: any) {
        console.error('[CALLBACK FATAL ERROR]', err);
        if (isMounted) {
          setErrorMessage(getAuthErrorMessage(err));
          setStatus('error');
        }
      }
    };

    processCallback();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [navigate, refreshOrganizations]);

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-[#050508] flex flex-col items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-950 border border-red-500/20 p-8 rounded-2xl text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold uppercase tracking-tight mb-3 text-red-400">
            Atenção
          </h2>
          <p className="text-sm text-slate-300 mb-6 leading-relaxed">
            {errorMessage || 'Não conseguimos processar o link de ativação da sua conta.'}
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => {
                setStatus('loading');
                window.location.reload();
              }}
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Tentar Novamente
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-3 rounded-xl bg-transparent border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Abrir Painel
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full py-3 rounded-xl bg-transparent border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Voltar para o Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'no-session') {
    return (
      <div className="min-h-screen bg-[#050508] flex flex-col items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-950 border border-slate-800 p-8 rounded-2xl text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400 mx-auto mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold uppercase tracking-tight mb-3 text-yellow-400">
            Sessão expirada ou inválida
          </h2>
          <p className="text-sm text-slate-300 mb-6 leading-relaxed">
            Nenhuma sessão de usuário ativa foi encontrada. Por favor, realize o login novamente para acessar seu racha.
          </p>
          <button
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
        <p className="text-xs text-slate-400 max-w-xs">
          Estamos preparando seu FutCRM. Isso deve levar apenas alguns segundos.
        </p>
      </div>
    </div>
  );
};

export default AuthCallback;
