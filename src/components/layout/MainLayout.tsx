import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppContext } from '../../store/AppContext';
import { useAuth } from '../../store/AuthContext';
import { useOrganization } from '../../store/OrganizationContext';
import {
  LogOut,
  Shield,
  Menu,
  X,
  Sparkles,
  LayoutDashboard,
  Users,
  PlaySquare,
  BarChart3,
  History as HistoryIcon,
  Trophy,
  CalendarCheck,
  DollarSign,
  Bell,
  Settings as SettingsIcon,
  Lock,
} from 'lucide-react';
import clsx from 'clsx';

interface MainLayoutProps {
  children: React.ReactNode;
}

const isDev =
  import.meta.env.DEV ||
  (typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { state, updateState } = useAppContext();
  const { signOut } = useAuth();
  const { currentOrganization, hasPremiumAccess } = useOrganization();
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
    { to: '/dashboard', Icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/players', Icon: Users, label: 'Jogadores' },
    { to: '/matches', Icon: PlaySquare, label: 'Partida' },
    { to: '/statistics', Icon: BarChart3, label: 'Estatísticas' },
    { to: '/history', Icon: HistoryIcon, label: 'Histórico' },
    { to: '/ranking', Icon: Trophy, label: 'Ranking' },
    { to: '/monthly', Icon: CalendarCheck, label: 'Mensalidade' },
    { to: '/finance', Icon: DollarSign, label: 'Financeiro' },
    { to: '/notices', Icon: Bell, label: 'Avisos' },
    { to: '/settings', Icon: SettingsIcon, label: 'Configurações' },
  ];

  return (
    <div className="flex flex-col h-screen min-h-screen relative overflow-hidden font-sans">
      {/* TOPBAR */}
      <header className="bg-dark-900 border-b border-white/10 h-16 px-4 flex justify-between items-center sticky top-0 z-30 shrink-0">
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="w-10 h-10 bg-dark-800 rounded-xl flex items-center justify-center text-slate-200 neon-btn-cyan cursor-pointer"
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className="flex-1 text-center flex items-center justify-center gap-3">
          <h1 className="text-xl font-black text-white uppercase tracking-wider">
            Fut<span className="text-primary">CRM</span>
          </h1>

          {/* Discrete indicator for Local Test / Dev Mode */}
          {isDev && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-purple-400" /> Modo Teste Local
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {currentOrganization && (
            <span className="hidden lg:inline-block text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg truncate max-w-[140px]">
              {currentOrganization.name}
            </span>
          )}

          <button
            onClick={toggleRole}
            className="bg-dark-800 text-neon-green border border-neon-green/40 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-[0_0_8px_rgba(0,255,136,0.2)] cursor-pointer"
          >
            <Shield size={14} /> <span>Perfil: {state.role}</span>
          </button>
          <button
            onClick={handleLogout}
            className="bg-dark-800 text-neon-red border border-neon-red/40 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center shadow-[0_0_8px_rgba(255,0,85,0.2)] cursor-pointer"
            title="Sair"
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        {/* SIDEBAR */}
        <div
          className={clsx(
            'absolute md:relative z-20 h-full w-64 bg-dark-950/95 backdrop-blur-md border-r border-white/5 p-3 flex flex-col gap-1 overflow-y-auto transition-transform duration-300',
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          )}
        >
          {navLinks.map((link) => {
            const isPremiumRoute = ['/ranking', '/finance', '/notices'].includes(link.to);
            const showLock = isPremiumRoute && !hasPremiumAccess;
            const IconComponent = link.Icon;
            const isSettings = link.to === '/settings';

            return (
              <React.Fragment key={link.to}>
                {isSettings && (
                  <div className="my-2 h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                )}
                <NavLink
                  to={link.to}
                  onClick={() => window.innerWidth < 768 && setIsSidebarOpen(false)}
                  className={({ isActive }) => {
                    const active = isActive && !showLock;
                    return clsx(
                      'group relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 active:scale-[0.98]',
                      showLock 
                        ? 'text-slate-500 cursor-not-allowed hover:bg-dark-800/30'
                        : active
                          ? 'bg-gradient-to-r from-primary/10 to-transparent border border-primary/20 text-white shadow-[0_0_15px_rgba(0,255,136,0.05)]'
                          : 'text-slate-400 hover:bg-dark-800 hover:text-white hover:translate-x-0.5'
                    );
                  }}
                >
                  {({ isActive }) => {
                    const active = isActive && !showLock;
                    return (
                      <>
                        {active && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[60%] bg-primary rounded-r-full shadow-[0_0_8px_rgba(0,255,136,0.6)]" />
                        )}
                        <div className="flex items-center gap-3.5 overflow-hidden">
                          <IconComponent 
                            className={clsx(
                              "w-[18px] h-[18px] shrink-0 transition-colors duration-200",
                              showLock 
                                ? "text-slate-500" 
                                : active 
                                  ? "text-primary" 
                                  : "text-slate-400 group-hover:text-slate-200"
                            )} 
                          />
                          <span className="truncate">{link.label}</span>
                        </div>
                        {showLock && (
                          <div className="bg-dark-900 px-1.5 py-0.5 rounded text-[10px] text-amber-400 shadow-[0_0_5px_rgba(234,179,8,0.1)] border border-amber-500/20 flex items-center gap-1 shrink-0 ml-2">
                            <Lock className="w-3 h-3" />
                            <span>PREMIUM</span>
                          </div>
                        )}
                      </>
                    );
                  }}
                </NavLink>
              </React.Fragment>
            );
          })}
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
