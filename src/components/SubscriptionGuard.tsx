import React from 'react';
import { Navigate } from 'react-router-dom';
import { useOrganization } from '../store/OrganizationContext';

interface SubscriptionGuardProps {
  children: React.ReactNode;
}

/**
 * SubscriptionGuard
 * Verifica se a organização atual tem assinatura válida (trial ativo ou active).
 * Se não tiver, redireciona para /subscription-expired.
 */
const SubscriptionGuard: React.FC<SubscriptionGuardProps> = ({ children }) => {
  const { loading, currentOrganization, isSubscriptionActive, isSuperAdmin } = useOrganization();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <div className="text-white text-sm font-semibold">Verificando assinatura...</div>
        </div>
      </div>
    );
  }

  // Super ADM tem bypass administrativo incondicional para entrar no app
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // Sem organização selecionada -> ProtectedRoute cuida
  if (!currentOrganization) {
    return <>{children}</>;
  }

  // Validação direta do status da organização para evitar atrasos de renderização
  const isStatusValid = (() => {
    const { subscription_status, trial_ends_at, subscription_ends_at } = currentOrganization;
    const now = Date.now();

    if (subscription_status === 'trial') {
      if (!trial_ends_at) return true;
      const trialTime = new Date(trial_ends_at).getTime();
      return !isNaN(trialTime) ? trialTime > now : true;
    }
    if (subscription_status === 'active') {
      if (!subscription_ends_at) return true;
      const subTime = new Date(subscription_ends_at).getTime();
      return !isNaN(subTime) ? subTime > now : true;
    }
    return false;
  })();

  // Assinatura ativa -> acesso liberado
  if (isStatusValid || isSubscriptionActive) {
    return <>{children}</>;
  }

  // Expirada/cancelada -> tela de expirada
  return <Navigate to="/subscription-expired" replace />;
};

export default SubscriptionGuard;
