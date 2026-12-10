import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { supabase } from '../lib/supabase';
import { SUPER_ADMIN_EMAIL } from './TrialExpiredPaywall';

const SuperAdminGuard: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [checkLoading, setCheckLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function checkAdmin() {
      if (!user) {
        if (isMounted) {
          setCheckLoading(false);
          setIsAdmin(false);
        }
        return;
      }

      const isMasterEmail = user.email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
      if (isMasterEmail) {
        if (isMounted) setIsAdmin(true);
        if (isMounted) setCheckLoading(false);
        return;
      }

      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('is_platform_admin');
        if (rpcError) {
          console.error('Erro ao verificar admin na rota protegida:', rpcError);
          if (isMounted) setIsAdmin(false);
        } else {
          if (isMounted) setIsAdmin(rpcData === true);
        }
      } catch (err) {
        console.error('Excecao na verificacao de admin na rota protegida:', err);
        if (isMounted) setIsAdmin(false);
      } finally {
        if (isMounted) setCheckLoading(false);
      }
    }

    if (!authLoading) {
      checkAdmin();
    }

    return () => {
      isMounted = false;
    };
  }, [user, authLoading]);

  if (authLoading || checkLoading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="text-white text-sm font-semibold">Validando acesso administrativo...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-[#050508] flex flex-col items-center justify-center">
        <div className="text-red-500 text-6xl mb-4"><i className="fa-solid fa-shield-halved"></i></div>
        <h1 className="text-white text-2xl font-bold mb-2">Acesso não autorizado</h1>
        <p className="text-slate-400 mb-6">Você não possui permissão para acessar esta área.</p>
        <button
          onClick={() => navigate('/')}
          className="bg-primary hover:bg-primary-hover text-white px-6 py-2 rounded-lg font-medium transition-colors"
        >
          Voltar ao Início
        </button>
      </div>
    );
  }

  return <Outlet />;
};

export default SuperAdminGuard;
