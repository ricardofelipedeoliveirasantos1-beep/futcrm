import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';

const ProtectedRoute: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { currentOrganization, organizations, loading: orgLoading } = useOrganization();

  if (authLoading || orgLoading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="text-white text-sm font-semibold">
          Carregando dados...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (organizations.length === 0) {
    return <Navigate to="/create-org" replace />;
  }

  if (!currentOrganization) {
    return <Navigate to="/select-org" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
