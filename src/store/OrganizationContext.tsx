import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { MatchFormat } from '../types';

export interface Organization {
  id: string;
  name: string;
  plan_type?: string;
  subscription_status?: string;
  trial_ends_at?: string;
  subscription_ends_at?: string;
  game_format?: MatchFormat;
}

export interface Membership {
  organization_id: string;
  role: string;
  organization: Organization;
}

export type SimulationMode = 'normal' | 'basic' | 'premium';

export const DEMO_ORGANIZATION: Organization = {
  id: 'demo-org-id',
  name: 'FutCRM Demo Team (Testes)',
  plan_type: 'premium',
  subscription_status: 'active',
  trial_ends_at: new Date(Date.now() + 30 * 86400000).toISOString(),
  subscription_ends_at: new Date(Date.now() + 365 * 86400000).toISOString(),
  game_format: 'Fut7',
};

interface OrganizationContextType {
  currentOrganization: Organization | null;
  organizationId: string | null;
  role: string | null;
  organizations: Membership[];
  loading: boolean;
  isSubscriptionActive: boolean;
  isPremium: boolean;
  hasPremiumAccess: boolean;
  effectivePremiumAccess: boolean;
  isSuperAdmin: boolean;
  simulationMode: SimulationMode;
  setSimulationMode: (mode: SimulationMode) => void;
  switchOrganization: (orgId: string) => void;
  updateCurrentOrganization: (org: Partial<Organization>) => void;
  updateGameFormat: (format: MatchFormat) => Promise<{ success: boolean; error?: string }>;
  refreshOrganizations: (targetOrgId?: string) => Promise<Membership[]>;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

export const OrganizationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isDemoAuth } = useAuth();
  const [organizations, setOrganizations] = useState<Membership[]>([]);
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);
  const [simulationMode, setSimulationModeState] = useState<SimulationMode>('normal');

  const setSimulationMode = useCallback((mode: SimulationMode) => {
    if (mode === 'normal') {
      localStorage.removeItem('futcrm_admin_sim_mode');
    } else {
      localStorage.setItem('futcrm_admin_sim_mode', mode);
    }
    setSimulationModeState(mode);

    // Se estiver em modo demo, reflete instantaneamente o plano na organização ativa
    if (isDemoAuth || user?.id === 'demo-super-admin-id') {
      const planType = mode === 'basic' ? 'basico' : 'premium';
      setCurrentOrganization(prev => prev ? { ...prev, plan_type: planType } : DEMO_ORGANIZATION);
      setOrganizations(prev =>
        prev.map(m => ({
          ...m,
          organization: { ...m.organization, plan_type: planType }
        }))
      );
    }
  }, [isDemoAuth, user?.id]);

  const loadOrganizations = useCallback(
    async (targetOrgId?: string, isExplicitRefresh: boolean = false): Promise<Membership[]> => {
      if (!user) {
        setOrganizations([]);
        setCurrentOrganization(null);
        setRole(null);
        setIsSuperAdmin(false);
        setSimulationModeState('normal');
        localStorage.removeItem('active_organization_id');
        setLoading(false);
        return [];
      }

      // Tratamento especial para MODO DE TESTES / DEMO LOCAL
      if (isDemoAuth || user.id === 'demo-super-admin-id') {
        setIsSuperAdmin(true);
        const savedSimMode = (localStorage.getItem('futcrm_admin_sim_mode') as SimulationMode) || 'normal';
        setSimulationModeState(savedSimMode);

        const currentPlan = savedSimMode === 'basic' ? 'basico' : 'premium';
        const savedDemoFormat = (localStorage.getItem('futcrm_demo_game_format') as MatchFormat) || 'Fut7';
        const demoOrg: Organization = {
          ...DEMO_ORGANIZATION,
          plan_type: currentPlan,
          game_format: savedDemoFormat,
        };

        const demoMemberships: Membership[] = [
          {
            organization_id: demoOrg.id,
            role: 'proprietario',
            organization: demoOrg,
          },
        ];

        setOrganizations(demoMemberships);
        setCurrentOrganization(demoOrg);
        setRole('proprietario');
        localStorage.setItem('active_organization_id', demoOrg.id);
        setLoading(false);
        return demoMemberships;
      }

      // Only show full-screen loading on initial boot when no organizations are loaded yet
      if (!isExplicitRefresh && organizations.length === 0) {
        setLoading(true);
      }

      try {
        // Verificar se é Super Admin (FAIL CLOSED)
        let isAdmin = false;
        let rpcData: any = null;
        let rpcError: any = null;
        try {
          const result = await supabase.rpc('is_platform_admin');
          rpcData = result.data;
          rpcError = result.error;
          if (rpcError) {
            console.error('Erro ao verificar status de admin:', rpcError);
            isAdmin = false;
          } else {
            isAdmin = rpcData === true;
          }
        } catch (e) {
          console.error('Exceção ao verificar status de admin:', e);
          isAdmin = false;
        }
        setIsSuperAdmin(isAdmin);

        console.log('[ADMIN RPC DEBUG][OrganizationContext]', {
          data: rpcData,
          error: rpcError?.message ?? null,
          code: rpcError?.code ?? null,
          hint: rpcError?.hint ?? null,
          details: rpcError?.details ?? null,
          userId: user?.id ?? null,
        });

        // Recuperar modo de simulação
        const savedSimMode = localStorage.getItem('futcrm_admin_sim_mode') as SimulationMode;

        if (isAdmin && (savedSimMode === 'basic' || savedSimMode === 'premium')) {
          setSimulationModeState(savedSimMode);
        } else {
          setSimulationModeState('normal');
          localStorage.removeItem('futcrm_admin_sim_mode');
        }

        const { data, error } = await supabase
          .from('organization_members')
          .select(`
            organization_id,
            role,
            organizations ( * )
          `)
          .eq('user_id', user.id);

        if (error) {
          console.error('Error loading organizations:', error);
          setOrganizations([]);
          setCurrentOrganization(null);
          setRole(null);
          return [];
        }

        if (data) {
          const memberships = data
            .map((m: any) => {
              const org = Array.isArray(m.organizations) ? m.organizations[0] : m.organizations;
              if (!org) return null;
              const savedFormat = (localStorage.getItem(`futcrm_format_${org.id}`) as MatchFormat) || null;
              return {
                organization_id: m.organization_id,
                role: m.role,
                organization: {
                  ...org,
                  game_format: (org.game_format as MatchFormat) || savedFormat || 'Fut7',
                },
              };
            })
            .filter((m: any) => !!m?.organization) as Membership[];

          setOrganizations(memberships);

          const explicitId = targetOrgId || localStorage.getItem('active_organization_id');
          const validMembership = explicitId
            ? memberships.find((m) => m.organization_id === explicitId)
            : null;

          if (validMembership) {
            setCurrentOrganization(validMembership.organization);
            setRole(validMembership.role);
            localStorage.setItem('active_organization_id', validMembership.organization_id);
          } else if (memberships.length === 1) {
            const single = memberships[0];
            setCurrentOrganization(single.organization);
            setRole(single.role);
            localStorage.setItem('active_organization_id', single.organization_id);
          } else if (memberships.length > 1) {
            const first = memberships[0];
            setCurrentOrganization(first.organization);
            setRole(first.role);
            localStorage.setItem('active_organization_id', first.organization_id);
          } else {
            setCurrentOrganization(null);
            setRole(null);
            localStorage.removeItem('active_organization_id');
          }

          return memberships;
        }
        return [];
      } catch (err) {
        console.error('Unexpected error loading organizations:', err);
        setOrganizations([]);
        setCurrentOrganization(null);
        setRole(null);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [user, isDemoAuth, organizations.length]
  );

  useEffect(() => {
    loadOrganizations();
  }, [loadOrganizations]);

  const switchOrganization = (orgId: string) => {
    const membership = organizations.find((m) => m.organization_id === orgId);
    if (membership) {
      setCurrentOrganization(membership.organization);
      setRole(membership.role);
      localStorage.setItem('active_organization_id', orgId);
    }
  };

  const updateCurrentOrganization = (updatedFields: Partial<Organization>) => {
    setCurrentOrganization((prev) => (prev ? { ...prev, ...updatedFields } : null));
    setOrganizations((prev) =>
      prev.map((m) =>
        m.organization_id === currentOrganization?.id
          ? { ...m, organization: { ...m.organization, ...updatedFields } }
          : m
      )
    );
  };

  const updateGameFormat = useCallback(
    async (format: MatchFormat): Promise<{ success: boolean; error?: string }> => {
      try {
        if (!currentOrganization) {
          return { success: false, error: 'Nenhuma organização ativa.' };
        }

        // Modo de testes / Demo local
        if (isDemoAuth || user?.id === 'demo-super-admin-id' || currentOrganization.id === 'demo-org-id') {
          localStorage.setItem('futcrm_demo_game_format', format);
          setCurrentOrganization((prev) => (prev ? { ...prev, game_format: format } : null));
          setOrganizations((prev) =>
            prev.map((m) =>
              m.organization_id === currentOrganization.id
                ? { ...m, organization: { ...m.organization, game_format: format } }
                : m
            )
          );
          return { success: true };
        }

        // Salvar fallback local
        localStorage.setItem(`futcrm_format_${currentOrganization.id}`, format);

        // Supabase update
        const { error } = await supabase
          .from('organizations')
          .update({ game_format: format })
          .eq('id', currentOrganization.id);

        if (error) {
          console.warn('Aviso ao atualizar game_format no Supabase (será sincronizado quando a migration for executada):', error.message);
        }

        setCurrentOrganization((prev) => (prev ? { ...prev, game_format: format } : null));
        setOrganizations((prev) =>
          prev.map((m) =>
            m.organization_id === currentOrganization.id
              ? { ...m, organization: { ...m.organization, game_format: format } }
              : m
          )
        );
        return { success: true };
      } catch (err: any) {
        console.error('Exceção ao atualizar formato de futebol:', err);
        return { success: false, error: err.message || 'Erro ao salvar modalidade de futebol.' };
      }
    },
    [currentOrganization, isDemoAuth, user?.id]
  );

  const refreshOrganizations = async (targetOrgId?: string): Promise<Membership[]> => {
    return await loadOrganizations(targetOrgId, true);
  };

  const checkSubscriptionStatus = (org: Organization | null): boolean => {
    if (!org) return false;
    // No modo demo a assinatura sempre é válida
    if (org.id === 'demo-org-id') return true;

    const { subscription_status, trial_ends_at, subscription_ends_at } = org;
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
  };

  const isSubscriptionActive = checkSubscriptionStatus(currentOrganization);
  const isPremium = currentOrganization?.plan_type === 'premium';
  const hasPremiumAccess = isPremium && isSubscriptionActive;

  // Acesso efetivo que controla a interface (permite simulação pelo Super ADM)
  const effectivePremiumAccess = React.useMemo(() => {
    if (isSuperAdmin) {
      if (simulationMode === 'premium') return true;
      if (simulationMode === 'basic') return false;
      return true; // 'normal' - Super ADM sempre tem acesso na interface
    }
    return hasPremiumAccess;
  }, [isSuperAdmin, simulationMode, hasPremiumAccess]);

  return (
    <OrganizationContext.Provider
      value={{
        currentOrganization,
        organizationId: currentOrganization?.id ?? null,
        role,
        organizations,
        loading,
        isSubscriptionActive,
        isPremium,
        hasPremiumAccess,
        effectivePremiumAccess,
        isSuperAdmin,
        simulationMode,
        setSimulationMode,
        switchOrganization,
        updateCurrentOrganization,
        updateGameFormat,
        refreshOrganizations,
      }}
    >
      {children}
    </OrganizationContext.Provider>
  );
};

export const useOrganization = () => {
  const context = useContext(OrganizationContext);
  if (context === undefined) {
    throw new Error('useOrganization must be used within an OrganizationProvider');
  }
  return context;
};
