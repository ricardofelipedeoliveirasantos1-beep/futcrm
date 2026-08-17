import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppContext } from '../../store/AppContext';
import { useAuth } from '../../store/AuthContext';
import { useOrganization } from '../../store/OrganizationContext';
import { LogOut, Shield, Menu, X } from 'lucide-react';
import clsx from 'clsx';

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { state, updateState } = useAppContext();
  const { signOut } = useAuth();
  const { hasPremiumAccess } = useOrganization();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    updateState({ isLoggedIn: false });
    localStorage.removeItem('active_organization_id');
    navigate('/login');
  };

  const toggleRole = () => {
    updateState({ role: state.role === 'ADM' ? 'Membro' : 'ADM' });
  };

  const navLinks = [
    { to: '/dashboard', icon: 'fa-solid fa-chart-pie', label: 'Dashboard' },
    { to: '/players', icon: 'fa-solid fa-users', label: 'Jogadores' },
    { to: '/matches', icon: 'fa-solid fa-futbol', label: 'Partida' },
    { to: '/statistics', icon: 'fa-solid fa-ranking-star', label: 'Estatísticas' },
    { to: '/history', icon: 'fa-solid fa-clock-rotate-left', label: 'Histórico' },
    { to: '/ranking', icon: 'fa-solid fa-trophy', label: 'Ranking' },
    { to: '/monthly', icon: 'fa-solid fa-calendar-check', label: 'Mensalidade' },
    { to: '/finance', icon: 'fa-solid fa-sack-dollar', label: 'Financeiro' },
    { to: '/notices', icon: 'fa-solid fa-bullhorn', label: 'Avisos' },
    { to: '/settings', icon: 'fa-solid fa-gear', label: 'Configurações' },
  ];

  return (
    <div className="flex flex-col h-screen min-h-screen relative overflow-hidden">
      {/* TOPBAR */}
      <header className="bg-dark-900 border-b border-white/10 h-16 px-4 flex justify-between items-center sticky top-0 z-30 shrink-0">
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="w-10 h-10 bg-dark-800 rounded-xl flex items-center justify-center text-slate-200 neon-btn-cyan cursor-pointer"
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        
        <div className="flex-1 text-center">
          <h1 className="text-xl font-black text-white uppercase tracking-wider">
            CRM<span className="text-neon-cyan">FUT</span>
          </h1>
        </div>
        
        <div className="flex items-center">
          <button 
            onClick={toggleRole}
            className="bg-dark-800 text-neon-green border border-neon-green/40 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-[0_0_8px_rgba(0,255,136,0.2)] cursor-pointer"
          >
            <Shield size={14} /> <span>Perfil: {state.role}</span>
          </button>
          <button 
            onClick={handleLogout}
            className="ml-2 bg-dark-800 text-neon-red border border-neon-red/40 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center shadow-[0_0_8px_rgba(255,0,85,0.2)] cursor-pointer"
            title="Sair"
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        {/* SIDEBAR */}
        <div className={clsx(
          "absolute md:relative z-20 h-full w-64 bg-dark-950/95 backdrop-blur-md border-r border-white/5 p-4 flex flex-col gap-2 overflow-y-auto transition-transform duration-300",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}>
          {navLinks.map((link) => {
            const isPremiumRoute = ['/ranking', '/finance', '/notices'].includes(link.to);
            const showLock = isPremiumRoute && !hasPremiumAccess;

            return (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => window.innerWidth < 768 && setIsSidebarOpen(false)}
                className={({ isActive }) => clsx(
                  "w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition cursor-pointer",
                  isActive 
                    ? "bg-neon-cyan text-slate-950 shadow-[0_0_12px_rgba(0,240,255,0.4)]" 
                    : "text-slate-400 hover:bg-dark-800 hover:text-white"
                )}
              >
                <div className="flex items-center gap-3.5">
                  <i className={link.icon}></i>
                  {link.label}
                </div>
                {showLock && (
                  <div className="bg-dark-900 px-1.5 py-0.5 rounded text-[10px] text-neon-orange shadow-[0_0_5px_rgba(255,153,0,0.1)] border border-neon-orange/20 flex items-center">
                    <i className="fa-solid fa-lock mr-1"></i>PRO
                  </div>
                )}
              </NavLink>
            );
          })}
          <div className="mt-auto text-center opacity-30 pointer-events-none">
            <i className="fa-solid fa-futbol text-4xl"></i>
          </div>
        </div>

        {/* OVERLAY MOBILE */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/60 z-10 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          ></div>
        )}

        {/* MAIN CONTENT */}
        <main className="flex-1 overflow-y-auto bg-dark-950 relative scroll-smooth p-4">
          {children}
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
