import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { useOrganization, type Organization } from '../store/OrganizationContext';
import TrialExpiredPaywall, { SUPER_ADMIN_EMAIL } from './TrialExpiredPaywall';

type SubscriptionOrg = Organization & {
  status_assinatura?: string;
  paid_until?: string | null;
  expira_em?: string | null;
};

const toTime = (value?: string | null): number | null => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

const SubscriptionGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const { currentOrganization, loading, updateCurrentOrganization } = useOrganization();

  const [org, setOrg] = useState<SubscriptionOrg | null>(currentOrganization as SubscriptionOrg | null);
  const [checking, setChecking] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const currentRef = useRef(currentOrganization);
  currentRef.current = currentOrganization;
  const updateRef = useRef(updateCurrentOrganization);
  updateRef.current = updateCurrentOrganization;

  const orgId =
    currentOrganization?.id ??
    (typeof window !== 'undefined' ? localStorage.getItem('active_organization_id') : null);

  // Verificação contínua de agora > expira_em (a cada 60s e ao voltar para a aba)
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const interval = window.setInterval(tick, 60_000);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', tick);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!orgId) {
        if (mounted) {
          setOrg(null);
          setChecking(false);
          setVerifying(false);
        }
        return;
      }

      setVerifying(true);
      const { data, error } = await supabase
        .from('organizations')
        .select(
          'id, name, plan_type, subscription_status, trial_ends_at, subscription_ends_at, status_assinatura, paid_until, expira_em'
        )
        .eq('id', orgId)
        .maybeSingle();

      if (!mounted) return;

      if (!error && data) {
        const next = data as SubscriptionOrg;
        setOrg(next);
        updateRef.current(next);
      } else {
        // Fallback caso coluna expira_em ainda não exista antes da migration 44
        const fallback = await supabase
          .from('organizations')
          .select('id, name, plan_type, subscription_status, trial_ends_at, subscription_ends_at, status_assinatura, paid_until')
          .eq('id', orgId)
          .maybeSingle();

        if (!mounted) return;
        if (!fallback.error && fallback.data) {
          const next = fallback.data as SubscriptionOrg;
          setOrg(next);
          updateRef.current(next);
        } else if (currentRef.current) {
          setOrg(currentRef.current as SubscriptionOrg);
        }
      }

      setNowMs(Date.now());
      setChecking(false);
      setVerifying(false);
    };

    load();

    const handleRefresh = () => setRefreshToken((value) => value + 1);
    window.addEventListener('futcrm:subscription-refresh', handleRefresh);

    return () => {
      mounted = false;
      window.removeEventListener('futcrm:subscription-refresh', handleRefresh);
    };
  }, [orgId, refreshToken]);

  if (
    user?.email?.toLowerCase() === SUPER_ADMIN_EMAIL &&
    (location.pathname === '/master' || location.pathname === '/super-admin')
  ) {
    return <>{children}</>;
  }

  if (loading || (checking && !org)) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#00F57A] border-t-transparent" />
          <span className="text-xs font-semibold text-slate-300">Verificando assinatura...</span>
        </div>
      </div>
    );
  }

  if (!org) {
    return <>{children}</>;
  }

  const statuses = [org.subscription_status, org.status_assinatura];
  const isExplicitlyBlocked = org.status_assinatura === 'bloqueado';
  const isExplicitlyExpired = org.status_assinatura === 'expirado';

  const trialEnd = toTime(org.trial_ends_at) ?? toTime(org.expira_em);
  const paidEnd = toTime(org.paid_until) ?? toTime(org.subscription_ends_at) ?? toTime(org.expira_em);

  const trialActive =
    !isExplicitlyBlocked &&
    !isExplicitlyExpired &&
    statuses.includes('trial') &&
    (trialEnd === null || nowMs <= trialEnd);

  const paidActive =
    !isExplicitlyBlocked &&
    !isExplicitlyExpired &&
    statuses.some((status) => status === 'active' || status === 'ativo') &&
    (paidEnd === null || nowMs <= paidEnd);

  if (!trialActive && !paidActive) {
    return (
      <TrialExpiredPaywall
        organizationName={org.name}
        organizationId={org.id}
        isBlocked={isExplicitlyBlocked}
        verifying={verifying}
        onVerify={() => setRefreshToken((value) => value + 1)}
      />
    );
  }

  const targetEnd = paidActive ? paidEnd : trialEnd;
  const daysLeft =
    targetEnd === null ? null : Math.max(1, Math.ceil((targetEnd - nowMs) / 86_400_000));

  const showBanner = daysLeft !== null;

  return (
    <div className={showBanner ? 'min-h-screen pt-7' : 'min-h-screen'}>
      {showBanner && (
        <div
          className={`fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 border-b px-4 py-1.5 text-center text-[11px] font-bold backdrop-blur-xl ${
            paidActive
              ? 'border-[#FFB800]/30 bg-[#0B0F17]/95 text-[#FFB800]'
              : 'border-[#00F57A]/30 bg-[#0B0F17]/95 text-[#00F57A]'
          }`}
        >
          <span>
            {paidActive
              ? `👑 Plano Pro: ${daysLeft} ${daysLeft === 1 ? 'dia restante' : 'dias restantes'}`
              : `⏳ Teste Grátis: ${daysLeft} ${daysLeft === 1 ? 'dia restante' : 'dias restantes'}`}
          </span>
        </div>
      )}
      {children}
    </div>
  );
};

export default SubscriptionGuard;
