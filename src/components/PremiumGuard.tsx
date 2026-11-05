import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';

interface PremiumGuardProps {
  children: React.ReactNode;
}

const PremiumGuard: React.FC<PremiumGuardProps> = ({ children }) => {
  const { loading: authLoading } = useAuth();
  const { loading: orgLoading, effectivePremiumAccess } = useOrganization();
  const navigate = useNavigate();

  if (authLoading || orgLoading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin h-8 w-8 text-neon-green" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <div className="text-white text-sm font-semibold">Verificando acesso...</div>
        </div>
      </div>
    );
  }

  if (effectivePremiumAccess) {
    return <>{children}</>;
  }

  // User does NOT have premium access
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
      <div className="w-20 h-20 bg-dark-800 rounded-full flex items-center justify-center border border-white/10 shadow-[0_0_30px_rgba(255,153,0,0.15)] mb-6">
        <i className="fa-solid fa-lock text-3xl text-neon-orange"></i>
      </div>
      
      <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-3">
        Recurso <span className="text-neon-orange">Premium</span>
      </h2>
      
      <p className="text-slate-400 max-w-md mx-auto mb-8">
        Este recurso é exclusivo do Plano Premium. 
        Desbloqueie o potencial total do seu racha com funcionalidades avançadas.
      </p>
      
      <div className="bg-dark-800/50 border border-white/5 rounded-2xl p-6 w-full max-w-sm mb-8 backdrop-blur-sm relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-gradient-to-r from-transparent via-neon-orange/30 to-transparent"></div>
        <div className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">Plano Premium</div>
        <div className="text-3xl font-black text-white mb-1">R$ 29,90<span className="text-sm text-slate-500 font-normal">/mês</span></div>
      </div>
      
      <button 
        onClick={() => navigate('/landing', { state: { showPlans: true, highlightPlan: 'premium' } })} 
        className="group relative flex justify-center items-center gap-2 rounded-xl bg-gradient-to-r from-neon-orange to-orange-500 py-3 px-8 text-sm font-black uppercase text-dark-950 shadow-[0_0_20px_rgba(255,153,0,0.2)] hover:shadow-[0_0_30px_rgba(255,153,0,0.4)] hover:scale-[1.02] transition-all cursor-pointer"
      >
        <i className="fa-solid fa-crown"></i>
        <span>Ver Plano Premium</span>
      </button>
    </div>
  );
};

export default PremiumGuard;
