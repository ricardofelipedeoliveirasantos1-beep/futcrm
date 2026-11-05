import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { supabase } from '../lib/supabase';

const isDevEnvironment = () => {
  return (
    import.meta.env.DEV ||
    (typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname.endsWith('.localhost')))
  );
};

const isSupabaseConfigured = () => {
  const url = import.meta.env.VITE_SUPABASE_URL || '';
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  return url !== '' && key !== '' && url.includes('supabase');
};

const SuperAdminGuard: React.FC = () => {
  const { user, loading: authLoading, isDemoAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [checkLoading, setCheckLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function checkAdmin() {
      // 1. Suporte imediato ao Modo de Testes / Super Admin Demo
      if (isDevEnvironment() && (isDemoAuth || user?.id === 'demo-super-admin-id')) {
        if (isMounted) {
          setIsAdmin(true);
          setCheckLoading(false);
        }
        return;
      }

      if (!isSupabaseConfigured()) {
        if (isMounted) {
          setCheckLoading(false);
          setIsAdmin(false);
        }
        return;
      }

      if (!user) {
        if (isMounted) {
          setCheckLoading(false);
          setIsAdmin(false);
        }
        return;
      }

      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('is_platform_admin');

        console.log('[ADMIN RPC DEBUG][SuperAdminGuard]', {
          data: rpcData,
          error: rpcError?.message ?? null,
          code: rpcError?.code ?? null,
          hint: rpcError?.hint ?? null,
          details: rpcError?.details ?? null
        });

        if (rpcError) {
          console.error("Erro ao verificar admin na rota protegida:", rpcError);
          if (isMounted) {
            setIsAdmin(false);
          }
        } else {
          if (isMounted) {
            setIsAdmin(rpcData === true);
          }
        }
      } catch (err) {
        console.error("Exceção na verificação de admin na rota protegida:", err);
        if (isMounted) {
          setIsAdmin(false);
        }
      } finally {
        if (isMounted) {
          setCheckLoading(false);
        }
      }
    }

    if (!authLoading) {
      checkAdmin();
    }

    return () => {
      isMounted = false;
    };
  }, [user, authLoading, isDemoAuth]);

  if (authLoading || checkLoading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="text-white text-sm font-semibold">Validando acesso administrativo...</div>
      </div>
    );
  }

  if (!user && (isSupabaseConfigured() || isDemoAuth)) {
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
