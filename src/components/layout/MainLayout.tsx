import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../../store/AppContext';
import { useAuth } from '../../store/AuthContext';
import { useOrganization } from '../../store/OrganizationContext';
import { playerService } from '../../services/playerService';
import { matchService } from '../../services/matchService';
import type { MatchFormat } from '../../types';
import {
  LogOut,
  Shield,
  Menu,
  X,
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
  FileText,
} from 'lucide-react';
import clsx from 'clsx';
import MobileNavbar from './MobileNavbar';
import PremiumFeatureModal from '../PremiumFeatureModal';

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { state, updateState } = useAppContext();
  const { signOut } = useAuth();
  const { currentOrganization, effectivePremiumAccess, isSuperAdmin, simulationMode, setSimulationMode } = useOrganization();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Fecha o menu lateral automaticamente ao navegar ou mudar de rota
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  // Reset and fetch derived state when organization or format changes
  const activeFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';
  const prevOrgRef = useRef<{ id: string | null; format: MatchFormat | null }>({ id: null, format: null });

  useEffect(() => {
    const currentId = currentOrganization?.id || null;
    const format = activeFormat;

    // Sincroniza state.currentFormat com a organização
    if (state.currentFormat !== format) {
      updateState({ currentFormat: format });
    }

    if (currentId && (currentId !== prevOrgRef.current.id || format !== prevOrgRef.current.format)) {
      console.log(`[MainLayout] Organization (${currentId}) or Format (${format}) changed, fetching fresh state...`);
      
      const fetchGlobalState = async () => {
        try {
          const [dbPlayers, dbMatches] = await Promise.all([
            playerService.getPlayers(currentId, format),
            matchService.getMatchHistoryFromSupabase(currentId, format)
          ]);
          
          const validPlayers = dbPlayers || [];
          const validMatches = dbMatches || [];
          
          const legacyPlayers = validPlayers.map((p: any) => ({
            ...p,
            matches: 0,
            goals: 0,
            assists: 0,
            yellowCards: 0,
            blueCards: 0,
            redCards: 0,
            value: p.daily_value || p.value || 0
          }));
          
          const recalculatedPlayers = matchService.recalculatePlayerTotalsFromHistory(legacyPlayers as any, validMatches);
          
          updateState({
            players: recalculatedPlayers,
            history: validMatches,
            expensesList: [],
            announcements: [],
            currentActiveMatchStats: null,
            currentFormat: format,
          });
        } catch (err) {
          console.error('[MainLayout] Error fetching global state:', err);
          updateState({
            players: [],
            history: [],
            expensesList: [],
            announcements: [],
            currentActiveMatchStats: null,
          });
        }
      };
      
      fetchGlobalState();
    } else if (!currentId && prevOrgRef.current.id !== null) {
      // Logged out or no org selected
      updateState({
        players: [],
        history: [],
        expensesList: [],
        announcements: [],
        currentActiveMatchStats: null,
      });
    }
    prevOrgRef.current = { id: currentId, format };
  }, [currentOrganization?.id, activeFormat, state.currentFormat, updateState]);

  const handleLogout = async () => {
    await signOut();
    updateState({ isLoggedIn: false });
    localStorage.removeItem('active_organization_id');
    localStorage.removeItem('futcrm_admin_sim_mode');
    navigate('/login');
  };

  const toggleRole = () => {
    updateState({ role: state.role === 'ADM' ? 'Membro' : 'ADM' });
  };

  const baseNavLinks = [
    { to: '/dashboard', Icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/players', Icon: Users, label: 'Jogadores' },
    { to: '/matches', Icon: PlaySquare, label: 'Partida' },
    { to: '/statistics', Icon: BarChart3, label: 'Estatísticas' },
    { to: '/history', Icon: HistoryIcon, label: 'Histórico' },
    { to: '/ranking', Icon: Trophy, label: 'Ranking' },
    { to: '/monthly', Icon: CalendarCheck, label: 'Mensalidade' },
    { to: '/finance', Icon: DollarSign, label: 'Financeiro' },
    { to: '/notices', Icon: Bell, label: 'Avisos' },
    { to: '/reports', Icon: FileText, label: 'Relatórios' },
    { to: '/settings', Icon: SettingsIcon, label: 'Configurações' },
  ];

  const navLinks = isSuperAdmin
    ? [{ to: '/super-admin', Icon: Shield, label: 'Super Admin' }, ...baseNavLinks]
    : baseNavLinks;

  return (
    <div className="flex flex-col h-screen min-h-screen relative overflow-hidden font-sans">
      {/* SIMULATION & SUPER ADMIN TEST BANNER */}
      {isSuperAdmin && (
        <div className="w-full bg-slate-950 border-b border-blue-500/30 px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 z-50 shrink-0 text-xs">
          <div className="flex items-center gap-2">
            <span className="bg-blue-600/20 text-blue-400 border border-blue-500/40 px-2 py-0.5 rounded font-black text-[10px] uppercase tracking-wider">
              🧪 MODO TESTES
            </span>
            <span className="text-slate-300 hidden sm:inline text-[11px]">
              Simulação de Plano: <strong className="text-white uppercase">{simulationMode === 'normal' ? 'Livre (Super Admin)' : simulationMode}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSimulationMode('basic')}
              className={clsx(
                "px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer",
                simulationMode === 'basic'
                  ? "bg-blue-600 text-white shadow-[0_0_10px_rgba(37,99,235,0.5)]"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              )}
            >
              Simular Básico
            </button>
            <button
              onClick={() => setSimulationMode('premium')}
              className={clsx(
                "px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer",
                simulationMode === 'premium'
                  ? "bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              )}
            >
              Simular Premium
            </button>
            <button
              onClick={() => setSimulationMode('normal')}
              className={clsx(
                "px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer",
                simulationMode === 'normal'
                  ? "bg-slate-800 text-white border border-slate-600"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              )}
            >
              Super Admin
            </button>
            <button
              onClick={() => navigate('/super-admin')}
              className="bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 px-2.5 py-1 rounded text-[11px] font-bold transition-all ml-1 cursor-pointer flex items-center gap-1"
            >
              <Shield size={12} /> Painel ADM
            </button>
          </div>
        </div>
      )}

      {/* TOPBAR */}
      <header className="bg-dark-900 border-b border-white/10 h-16 px-4 flex justify-between items-center sticky top-0 z-50 shrink-0">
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
          <span 
            title={`Modalidade ativa: ${activeFormat.toUpperCase()}`}
            className="px-2.5 py-0.5 rounded-lg bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan text-[11px] font-black tracking-wider uppercase flex items-center gap-1 shadow-[0_0_8px_rgba(0,240,255,0.15)]"
          >
            ⚽ {activeFormat.toUpperCase()}
          </span>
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
            'absolute md:relative z-50 h-full w-64 bg-dark-950/95 backdrop-blur-md border-r border-white/5 p-3 flex flex-col gap-1 overflow-y-auto transition-transform duration-300',
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          )}
        >
          {navLinks.map((link) => {
            const isPremiumRoute = ['/ranking', '/finance', '/notices', '/monthly', '/reports'].includes(link.to);
            const showLock = isPremiumRoute && !effectivePremiumAccess;
            const IconComponent = link.Icon;
            const isSettings = link.to === '/settings';

            return (
              <React.Fragment key={link.to}>
                {isSettings && (
                  <div className="my-2 h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                )}
                <NavLink
                  to={showLock ? '#' : link.to}
                  onClick={(e) => {
                    setIsSidebarOpen(false);
                    if (showLock) {
                      e.preventDefault();
                      setIsPremiumModalOpen(true);
                    }
                  }}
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
            className="fixed inset-0 bg-black/60 z-40 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          ></div>
        )}

        {/* MAIN CONTENT */}
        <main className="flex-1 overflow-y-auto bg-dark-950 relative z-0 scroll-smooth p-4 pb-28 md:pb-4">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVBAR */}
      <MobileNavbar onOpenPremiumModal={() => setIsPremiumModalOpen(true)} />

      <PremiumFeatureModal 
        isOpen={isPremiumModalOpen} 
        onClose={() => setIsPremiumModalOpen(false)} 
      />
    </div>
  );
};

export default MainLayout;
