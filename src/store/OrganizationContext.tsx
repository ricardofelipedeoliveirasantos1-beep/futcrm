import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface Organization {
  id: string;
  name: string;
  plan_type?: string;
  subscription_status?: string;
  trial_ends_at?: string;
  subscription_ends_at?: string;
}

interface Membership {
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
  refreshOrganizations: () => Promise<void>;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

export const OrganizationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState<Membership[]>([]);
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadOrganizations = useCallback(async () => {
    if (!user) {
      setOrganizations([]);
      setCurrentOrganization(null);
      setRole(null);
      localStorage.removeItem('active_organization_id');
      setLoading(false);
      return;
    }

    setLoading(true);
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
      } else if (data) {
        const memberships = data.map((m: any) => ({
          organization_id: m.organization_id,
          role: m.role,
          organization: Array.isArray(m.organizations) ? m.organizations[0] : m.organizations
        })) as Membership[];

        setOrganizations(memberships);

        // Check saved preference
        const savedOrgId = localStorage.getItem('active_organization_id');
        const validMembership = memberships.find(m => m.organization_id === savedOrgId);

        if (validMembership) {
          setCurrentOrganization(validMembership.organization);
          setRole(validMembership.role);
        } else if (memberships.length === 1) {
          // Auto-select if there's only one
          const single = memberships[0];
          setCurrentOrganization(single.organization);
          setRole(single.role);
          localStorage.setItem('active_organization_id', single.organization_id);
        } else {
          // Needs to select or has no orgs
          setCurrentOrganization(null);
          setRole(null);
        }
      }
    } catch (err) {
      console.error('Unexpected error loading organizations:', err);
      setOrganizations([]);
      setCurrentOrganization(null);
      setRole(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrganizations();
  }, [loadOrganizations]);

  const switchOrganization = (orgId: string) => {
    const membership = organizations.find(m => m.organization_id === orgId);
    if (membership) {
      setCurrentOrganization(membership.organization);
      setRole(membership.role);
      localStorage.setItem('active_organization_id', orgId);
    }
  };

  const refreshOrganizations = async () => {
    await loadOrganizations();
  };

  const isSubscriptionActive = (): boolean => {
    if (!currentOrganization) return false;
    const { subscription_status, trial_ends_at, subscription_ends_at } = currentOrganization;
    const now = new Date();
    
    if (subscription_status === 'trial' && trial_ends_at && new Date(trial_ends_at) > now) {
      return true;
    }
    if (subscription_status === 'active' && (!subscription_ends_at || new Date(subscription_ends_at) > now)) {
      return true;
    }
    return false;
  };

  const isPremium = currentOrganization?.plan_type === 'premium';
  const hasPremiumAccess = isPremium && isSubscriptionActive();

  return (
    <OrganizationContext.Provider value={{
      currentOrganization,
      organizationId: currentOrganization?.id ?? null,
      role,
      organizations,
      loading,
      isSubscriptionActive: isSubscriptionActive(),
      isPremium,
      hasPremiumAccess,
      switchOrganization,
      refreshOrganizations
    }}>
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
