import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import SaasLanding from './pages/SaasLanding';

// Auth Pages
import Login from './pages/Login';
import Register from './pages/Register';
import CreateOrganization from './pages/CreateOrganization';
import SelectOrganization from './pages/SelectOrganization';
import ProtectedRoute from './components/ProtectedRoute';
import PremiumGuard from './components/PremiumGuard';
import SuperAdminGuard from './components/SuperAdminGuard';

// Dashboard Pages
import Dashboard from './pages/Dashboard';
import Players from './pages/Players';
import Matches from './pages/Matches';
import Statistics from './pages/Statistics';
import History from './pages/History';
import Ranking from './pages/Ranking';
import MonthlyPayments from './pages/MonthlyPayments';
import Finance from './pages/Finance';
import Notices from './pages/Notices';
import Settings from './pages/Settings';

// Admin Pages
import SuperAdminPage from './pages/admin/SuperAdminPage';

import { Outlet } from 'react-router-dom';
import { useAuth } from './store/AuthContext';

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="text-white text-sm font-semibold">Verificando acesso...</div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/landing" element={<SaasLanding />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Organization Onboarding (Requires Auth but maybe no org yet) */}
        <Route path="/create-org" element={<RequireAuth><CreateOrganization /></RequireAuth>} />
        <Route path="/select-org" element={<RequireAuth><SelectOrganization /></RequireAuth>} />

        {/* Protected Dashboard Routes (Requires Auth and active Org) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route element={<MainLayout><Outlet /></MainLayout>}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="players" element={<Players />} />
            <Route path="matches" element={<Matches />} />
            <Route path="statistics" element={<Statistics />} />
            <Route path="history" element={<History />} />
            <Route path="monthly" element={<MonthlyPayments />} />
            <Route path="settings" element={<Settings />} />

            {/* Premium Routes */}
            <Route element={<PremiumGuard><Outlet /></PremiumGuard>}>
              <Route path="ranking" element={<Ranking />} />
              <Route path="finance" element={<Finance />} />
              <Route path="notices" element={<Notices />} />
            </Route>
          </Route>
        </Route>
        
        {/* Super Admin Routes */}
        <Route element={<SuperAdminGuard />}>
          <Route path="/super-admin" element={<SuperAdminPage />} />
        </Route>
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
