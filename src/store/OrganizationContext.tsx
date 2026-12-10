import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { MatchFormat } from '../types';
import { SUPER_ADMIN_EMAIL } from '../components/TrialExpiredPaywall';

export interface Organization {
  id: string;
  name: string;
  plan_type?: string;
  subscription_status?: string;
  trial_ends_at?: string;
  subscription_ends_at?: string;
  game_format?: MatchFormat;
  logo_url?: string | null;
}

export interface Membership {
  organization_id: string;
  role: string;
  organization: Organization;
}

export type SimulationMode = 'normal' | 'basic' | 'premium';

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
  isTrial: boolean;
  isSuperAdmin: boolean;
  simulationMode: SimulationMode;
  setSimulationMode: (mode: SimulationMode) => void;
  switchOrganization: (orgId: string) => void;
  updateCurrentOrganization: (org: Partial<Organization>) => void;
  updateLogoUrl: (logoUrl: string) => Promise<{ success: boolean; error?: string }>;
  refreshOrganizations: (targetOrgId?: string) => Promise<Membership[]>;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

export const OrganizationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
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
  }, []);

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

      if (!isExplicitRefresh && organizations.length === 0) {
        setLoading(true);
      }

      try {
        let isAdmin = user.email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
        try {
          const result = await supabase.rpc('is_platform_admin');
          if (!result.error && result.data === true) {
            isAdmin = true;
          } else if (result.error) {
            console.error('Erro ao verificar status de admin:', result.error);
          }
        } catch (e) {
          console.error('Excecao ao verificar status de admin:', e);
        }
        setIsSuperAdmin(isAdmin);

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

        const rawMemberships = data || [];
        const orgIds = rawMemberships.map((m: any) => m.organization_id);

        let settingsMap: Record<string, any> = {};
        if (orgIds.length > 0) {
          try {
            const { data: settingsData } = await supabase
              .from('settings')
              .select('organization_id, logo_url')
              .in('organization_id', orgIds);

            if (settingsData) {
              settingsData.forEach((s: any) => {
                settingsMap[s.organization_id] = s;
              });
            }
          } catch (e) {
            console.error('Erro ao carregar settings das organizações:', e);
          }
        }

        const memberships = rawMemberships
          .map((m: any) => {
            const org = Array.isArray(m.organizations) ? m.organizations[0] : m.organizations;
            if (!org) return null;
            const orgSettings = settingsMap[m.organization_id];

            return {
              organization_id: m.organization_id,
              role: m.role,
              organization: {
                ...org,
                game_format: (org.game_format as MatchFormat) || 'Fut7',
                logo_url: orgSettings?.logo_url || org.logo_url || null,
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
    [user, organizations.length]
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
    // A modalidade e imutavel: nunca permitir alteracao via estado do cliente.
    const safeFields = { ...updatedFields };
    delete safeFields.game_format;

    setCurrentOrganization((prev) => (prev ? { ...prev, ...safeFields } : null));
    setOrganizations((prev) =>
      prev.map((m) =>
        m.organization_id === currentOrganization?.id
          ? { ...m, organization: { ...m.organization, ...safeFields } }
          : m
      )
    );
  };

  const updateLogoUrl = useCallback(
    async (logoUrl: string): Promise<{ success: boolean; error?: string }> => {
      try {
        if (!currentOrganization) {
          return { success: false, error: 'Nenhuma organização ativa.' };
        }

        const { error } = await supabase
          .from('settings')
          .update({ logo_url: logoUrl, updated_at: new Date().toISOString() })
          .eq('organization_id', currentOrganization.id);

        if (error) {
          console.error('Erro ao salvar logo da organização:', error);
          return { success: false, error: error.message || 'Erro ao salvar a logo do racha.' };
        }

        setCurrentOrganization((prev) => (prev ? { ...prev, logo_url: logoUrl } : null));
        setOrganizations((prev) =>
          prev.map((m) =>
            m.organization_id === currentOrganization.id
              ? { ...m, organization: { ...m.organization, logo_url: logoUrl } }
              : m
          )
        );
        return { success: true };
      } catch (err: any) {
        console.error('Exceção ao atualizar logo do racha:', err);
        return { success: false, error: err.message || 'Erro ao salvar a logo do racha.' };
      }
    },
    [currentOrganization]
  );

  const refreshOrganizations = async (targetOrgId?: string): Promise<Membership[]> => {
    return await loadOrganizations(targetOrgId, true);
  };

  const checkSubscriptionStatus = (org: Organization | null): boolean => {
    if (!org) return false;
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
  const isTrial = currentOrganization?.subscription_status === 'trial' && isSubscriptionActive;
  // Plano único: qualquer assinatura ativa/trial libera acesso completo (compatível com registros legados "basic")
  const isPremium = isSubscriptionActive;
  const hasPremiumAccess = isSubscriptionActive;

  const effectivePremiumAccess = React.useMemo(() => {
    if (isSuperAdmin) {
      if (simulationMode === 'premium') return true;
      if (simulationMode === 'basic') return false;
      return true;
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
        isTrial,
        isSuperAdmin,
        simulationMode,
        setSimulationMode,
        switchOrganization,
        updateCurrentOrganization,
        updateLogoUrl,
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
