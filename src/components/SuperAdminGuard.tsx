import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { supabase } from '../lib/supabase';

const isSupabaseConfigured = () => {
  const url = import.meta.env.VITE_SUPABASE_URL || '';
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  return url !== '' && key !== '' && url.includes('supabase');
};

const SuperAdminGuard: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [checkLoading, setCheckLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function checkAdmin() {
      if (!isSupabaseConfigured()) {
        if (isMounted) {
          setCheckLoading(false);
          setIsAdmin(true);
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
        const { data, error } = await supabase.rpc('is_platform_admin');
        
        if (error) {
          console.warn("RPC is_platform_admin não disponível. Acessando em modo demo.");
          if (isMounted) {
            setIsAdmin(true);
          }
        } else {
          if (isMounted) {
            setIsAdmin(data === true);
          }
        }
      } catch (err) {
        console.warn("Erro na verificação de admin. Acessando em modo demo.");
        if (isMounted) {
          setIsAdmin(true);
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
  }, [user, authLoading]);

  if (authLoading || checkLoading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="text-white text-sm font-semibold">Validando acesso administrativo...</div>
      </div>
    );
  }

  if (!user && isSupabaseConfigured()) {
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
