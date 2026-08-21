import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

export interface Organization {
  id: string;
  name: string;
  plan_type?: string;
  subscription_status?: string;
  trial_ends_at?: string;
  subscription_ends_at?: string;
}

export interface Membership {
  organization_id: string;
  role: string;
  organization: Organization;
}

interface OrganizationContextType {
  currentOrganization: Organization | null;
  organizationId: string | null;
  role: string | null;
  organizations: Membership[];
  loading: boolean;
  isSubscriptionActive: boolean;
  isPremium: boolean;
  hasPremiumAccess: boolean;
  switchOrganization: (orgId: string) => void;
  updateCurrentOrganization: (org: Partial<Organization>) => void;
  refreshOrganizations: (targetOrgId?: string) => Promise<Membership[]>;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

export const OrganizationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState<Membership[]>([]);
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadOrganizations = useCallback(
    async (targetOrgId?: string, isExplicitRefresh: boolean = false): Promise<Membership[]> => {
      if (!user) {
        setOrganizations([]);
        setCurrentOrganization(null);
        setRole(null);
        localStorage.removeItem('active_organization_id');
        setLoading(false);
        return [];
      }

      // Only show full-screen loading on initial boot when no organizations are loaded yet
      if (!isExplicitRefresh && organizations.length === 0) {
        setLoading(true);
      }

      try {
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
            .map((m: any) => ({
              organization_id: m.organization_id,
              role: m.role,
              organization: Array.isArray(m.organizations) ? m.organizations[0] : m.organizations,
            }))
            .filter((m: any) => !!m.organization) as Membership[];

          setOrganizations(memberships);

          // Prioridade de seleção:
          // 1. targetOrgId passado explicitamente
          // 2. localStorage ('active_organization_id')
          // 3. Primeira organização se tiver apenas 1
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
    [user, organizations.length]
  );

  useEffect(() => {
    loadOrganizations();
  }, [user]);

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
  const isPremium = currentOrganization?.plan_type === 'premium';
  const hasPremiumAccess = isPremium && isSubscriptionActive;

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
        switchOrganization,
        updateCurrentOrganization,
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
