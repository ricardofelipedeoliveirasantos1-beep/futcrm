import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';

const ProtectedRoute: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { currentOrganization, organizations, loading: orgLoading, switchOrganization, isSuperAdmin } = useOrganization();
  const location = useLocation();

  if (authLoading || orgLoading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <div className="text-white text-xs font-semibold">Carregando dados...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Se o usuário não tem nenhuma organização, vai direto para o onboarding
  // (A menos que seja Super ADM, que pode ir direto para o painel /super-admin)
  if (organizations.length === 0) {
    if (isSuperAdmin) {
      return <Navigate to="/super-admin" replace />;
    }
    return <Navigate to="/onboarding" replace />;
  }

  // Se tem organizações mas ainda não tem uma selecionada
  if (!currentOrganization) {
    if (organizations.length === 1) {
      switchOrganization(organizations[0].organization_id);
    } else {
      if (isSuperAdmin) {
        return <Navigate to="/super-admin" replace />;
      }
      return <Navigate to="/select-org" replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
