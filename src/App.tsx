import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import SaasLanding from './pages/SaasLanding';

// Auth & Onboarding Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import SelectOrganization from './pages/SelectOrganization';
import ProtectedRoute from './components/ProtectedRoute';
import PremiumGuard from './components/PremiumGuard';
import SubscriptionGuard from './components/SubscriptionGuard';
import SuperAdminGuard from './components/SuperAdminGuard';
import MasterPanel from './pages/MasterPanel';

// Dashboard Pages
import Dashboard from './pages/Dashboard';
import Players from './pages/Players';
import Matches from './pages/Matches';
import History from './pages/History';
import Ranking from './pages/Ranking';
import MonthlyPayments from './pages/MonthlyPayments';
import Finance from './pages/Finance';
import Notices from './pages/Notices';
import Settings from './pages/Settings';
import SubscriptionExpiredPage from './pages/SubscriptionExpiredPage';
import AuthCallback from './pages/AuthCallback';
import VerifyPhone from './pages/VerifyPhone';

// Admin Pages


import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './store/AuthContext';

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="text-white text-sm font-semibold flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span>Verificando acesso...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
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
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/verify-phone" element={<SubscriptionGuard><RequireAuth><VerifyPhone /></RequireAuth></SubscriptionGuard>} />

        {/* Organization Onboarding (Requires Auth) */}
        <Route
          path="/onboarding"
          element={
            <SubscriptionGuard>
              <RequireAuth>
                <Onboarding />
              </RequireAuth>
            </SubscriptionGuard>
          }
        />
        <Route path="/create-org" element={<Navigate to="/onboarding" replace />} />
        <Route
          path="/select-org"
          element={
            <SubscriptionGuard>
              <RequireAuth>
                <SelectOrganization />
              </RequireAuth>
            </SubscriptionGuard>
          }
        />

        {/* Protected Dashboard Routes (Requires Auth and active Org) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<SubscriptionGuard><Outlet /></SubscriptionGuard>}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/subscription-expired" element={<SubscriptionExpiredPage />} />
            <Route element={<MainLayout><Outlet /></MainLayout>}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="players" element={<Players />} />
              <Route path="matches" element={<Matches />} />
              <Route path="statistics" element={<Navigate to="/dashboard" replace />} />
              <Route path="history" element={<History />} />
              <Route path="settings" element={<Settings />} />

              {/* Premium Routes */}
              <Route
                element={
                  <PremiumGuard>
                    <Outlet />
                  </PremiumGuard>
                }
              >
                <Route path="ranking" element={<Ranking />} />
                <Route path="monthly" element={<MonthlyPayments />} />
                <Route path="finance" element={<Finance />} />
                <Route path="notices" element={<Notices />} />
                <Route path="reports" element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Route>
          </Route>
        </Route>

        {/* Painel Master Independente (Exclusivo Super Admin) */}
        <Route element={<SuperAdminGuard />}>
          <Route path="/master" element={<MasterPanel />} />
          <Route path="/super-admin" element={<Navigate to="/master" replace />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
