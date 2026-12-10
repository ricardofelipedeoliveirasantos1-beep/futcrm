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
  Swords,
  History as HistoryIcon,
  Trophy,
  CalendarCheck,
  Wallet,
  Bell,
  FileSpreadsheet,
  Settings as SettingsIcon,
  Lock,
  Crown,
  LogIn,
} from 'lucide-react';
import clsx from 'clsx';
import MobileNavbar from './MobileNavbar';
import { SUPER_ADMIN_EMAIL } from '../TrialExpiredPaywall';


interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { state, updateState } = useAppContext();
  const { user, signOut } = useAuth();
  const { currentOrganization, effectivePremiumAccess, isSuperAdmin, simulationMode, setSimulationMode, role } = useOrganization();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCrownMenuOpen, setIsCrownMenuOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef<HTMLElement | null>(null);

  // Fecha menus automaticamente ao navegar ou mudar de rota
  useEffect(() => {
    setIsSidebarOpen(false);
    setIsCrownMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isSidebarOpen) return;

    const body = document.body;
    const main = mainRef.current;
    const previousOverflow = body.style.overflow;
    const previousPosition = body.style.position;
    const previousTop = body.style.top;
    const previousWidth = body.style.width;
    const previousMainOverflow = main?.style.overflow ?? '';
    const scrollY = window.scrollY;
    const mainScrollTop = main?.scrollTop ?? 0;

    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    body.dataset.sidebarOpen = 'true';
    if (main) main.style.overflow = 'hidden';

    const preventBackgroundMovement = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.('[data-sidebar-scroll]')) {
        event.preventDefault();
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsSidebarOpen(false);
    };

    document.addEventListener('touchmove', preventBackgroundMovement, { passive: false });
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('touchmove', preventBackgroundMovement);
      document.removeEventListener('keydown', handleEscape);
      body.style.overflow = previousOverflow;
      body.style.position = previousPosition;
      body.style.top = previousTop;
      body.style.width = previousWidth;
      delete body.dataset.sidebarOpen;
      if (main) {
        main.style.overflow = previousMainOverflow;
        main.scrollTop = mainScrollTop;
      }
      window.scrollTo(0, scrollY);
    };
  }, [isSidebarOpen]);

  // Reset and fetch derived state when organization or format changes
  const activeFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';
  const prevOrgRef = useRef<{ id: string | null; format: MatchFormat | null }>({ id: null, format: null });

  useEffect(() => {
    const currentId = currentOrganization?.id || null;
    const format = activeFormat;

    const orgOrFormatChanged = currentId !== prevOrgRef.current.id || format !== prevOrgRef.current.format;

    if (orgOrFormatChanged) {
      prevOrgRef.current = { id: currentId, format };

      if (currentId) {
        Promise.all([
          playerService.getPlayers(currentId, format),
          matchService.getMatchHistoryFromSupabase(currentId, format)
        ]).then(([dbPlayers, dbMatches]) => {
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
        }).catch(err => {
          console.error('[MainLayout] Error fetching global state:', err);
          updateState({
            players: [],
            history: [],
            expensesList: [],
            announcements: [],
            currentActiveMatchStats: null,
            currentFormat: format,
          });
        });
      } else {
        updateState({
          players: [],
          history: [],
          expensesList: [],
          announcements: [],
          currentActiveMatchStats: null,
          currentFormat: format,
        });
      }
    }
  }, [currentOrganization?.id, activeFormat, updateState]);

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
    { to: '/matches', Icon: Swords, label: 'Partida' },
    { to: '/history', Icon: HistoryIcon, label: 'Histórico' },
    { to: '/ranking', Icon: Trophy, label: 'Ranking' },
    { to: '/monthly', Icon: CalendarCheck, label: 'Mensalidade' },
    { to: '/finance', Icon: Wallet, label: 'Financeiro' },
    { to: '/notices', Icon: Bell, label: 'Avisos' },
    { to: '/reports', Icon: FileSpreadsheet, label: 'Relatórios' },
    { to: '/settings', Icon: SettingsIcon, label: 'Configurações' },
  ];

  const isMaster = user?.email?.toLowerCase() === SUPER_ADMIN_EMAIL;
  const navLinks = isMaster
    ? [{ to: '/super-admin', Icon: Crown, label: 'Painel Master' }, ...baseNavLinks]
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
      <header className="bg-dark-900 border-b border-white/10 h-16 px-4 flex justify-between items-center sticky top-0 z-50 shrink-0 relative">
        {/* LADO ESQUERDO: Apenas o menu hambúrguer */}
        <button
          type="button"
          aria-label={isSidebarOpen ? 'Fechar menu lateral' : 'Abrir menu lateral'}
          aria-expanded={isSidebarOpen}
          aria-controls="menu-lateral"
          onClick={() => {
            setIsSidebarOpen((open) => !open);
            setIsCrownMenuOpen(false);
          }}
          className="w-10 h-10 bg-dark-800 rounded-xl flex items-center justify-center text-slate-200 neon-btn-cyan cursor-pointer shrink-0"
          title="Menu Lateral"
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* CENTRO: APENAS A LOGO CIRCULAR DO RACHA */}
        <div className="flex-1 flex items-center justify-center">
          {currentOrganization?.logo_url ? (
            <img
              src={currentOrganization.logo_url}
              alt={currentOrganization.name || 'Logo do Racha'}
              className="w-11 h-11 rounded-full object-cover border-2 border-neon-cyan/70 shadow-[0_0_15px_rgba(0,240,255,0.4)] shrink-0 bg-dark-950 cursor-pointer hover:scale-105 transition-transform"
              title={currentOrganization.name}
            />
          ) : (
            <div 
              title={currentOrganization?.name || 'Racha FC'}
              className="w-11 h-11 rounded-full bg-gradient-to-br from-dark-800 to-dark-950 border-2 border-neon-cyan/60 flex items-center justify-center text-neon-cyan shadow-[0_0_15px_rgba(0,240,255,0.3)] shrink-0 font-black text-base uppercase cursor-pointer hover:scale-105 transition-transform"
            >
              {currentOrganization?.name ? currentOrganization.name.substring(0, 2).toUpperCase() : '⚽'}
            </div>
          )}
        </div>

        {/* LADO DIREITO: APENAS A COROA DO ADMINISTRADOR */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsCrownMenuOpen(!isCrownMenuOpen);
              setIsSidebarOpen(false);
            }}
            title="Administrador do Racha (Clique para opções de conta)"
            className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500/20 via-yellow-500/10 to-amber-500/20 border border-yellow-500/50 flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.3)] hover:scale-105 hover:border-yellow-400 transition-all cursor-pointer"
          >
            <Crown className="w-6 h-6 text-yellow-400 drop-shadow-[0_0_8px_rgba(234,179,8,0.9)] animate-pulse" />
          </button>

          {/* DROPDOWN MENU DA COROA AO CLICAR */}
          {isCrownMenuOpen && (
            <div className="absolute right-0 top-14 w-64 bg-dark-900 border border-amber-500/30 rounded-2xl shadow-2xl p-4 z-50 backdrop-blur-xl animate-fadeIn space-y-3">
              <div className="flex items-center gap-3 pb-3 border-b border-white/10">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Crown className="w-5 h-5 text-yellow-400" />
                </div>
                <div className="overflow-hidden">
                  <span className="text-xs font-black text-yellow-400 uppercase tracking-wider block">
                    {role === 'proprietario' ? 'Proprietário ADM' : 'Administrador'}
                  </span>
                  <span className="text-[11px] text-slate-300 truncate block font-medium">
                    {user?.email || 'adm@racha.com'}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate block font-bold">
                    {currentOrganization?.name || 'Seu Time'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsCrownMenuOpen(false);
                    toggleRole();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl bg-dark-800 hover:bg-dark-700 text-xs font-bold text-slate-200 flex items-center justify-between transition cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-neon-green" />
                    <span>Visão Perfil: {state.role}</span>
                  </span>
                  <span className="text-[10px] text-neon-green uppercase font-black">Alternar</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsCrownMenuOpen(false);
                    navigate('/select-org');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl bg-dark-800 hover:bg-dark-700 text-xs font-bold text-slate-200 flex items-center gap-2 transition cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-neon-cyan" />
                  <span>Trocar de Racha / Time</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsCrownMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-black border border-red-500/30 flex items-center gap-2 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-red-400" />
                  <span>Sair da Conta (Logout)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        {/* SIDEBAR */}
        <aside
          id="menu-lateral"
          aria-label="Menu Lateral"
          data-sidebar-scroll
          style={{ WebkitOverflowScrolling: 'touch' }}
          className={clsx(
            'fixed inset-y-0 left-0 z-[100] flex h-[100dvh] max-h-[100dvh] w-[min(86vw,320px)] flex-col gap-1 overflow-y-auto overscroll-contain border-r border-white/10 bg-[#0B0E14]/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] shadow-[20px_0_60px_rgba(0,0,0,0.7)] backdrop-blur-2xl transition-transform duration-300 ease-out will-change-transform md:static md:z-auto md:h-full md:w-64 md:pb-3 md:pt-3 md:shadow-none',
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
                  onClick={() => { setIsSidebarOpen(false); }}
                  className={({ isActive }) => {
                    const active = isActive && !showLock;
                    return clsx(
                      'group relative flex min-h-[46px] w-full shrink-0 items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold transition-all duration-200 active:scale-[0.98]',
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
        </aside>

        {/* OVERLAY MOBILE */}
        {isSidebarOpen && (
          <div
            role="presentation"
            className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* MAIN CONTENT */}
        <main ref={mainRef} className="relative z-0 flex-1 overflow-y-auto bg-dark-950 p-4 pb-28 scroll-smooth md:pb-4">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVBAR */}
      <MobileNavbar />

      {isMaster && (
        <button
          type="button"
          onClick={() => navigate('/super-admin')}
          className="md:hidden fixed bottom-24 right-4 z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-amber-400/60 bg-zinc-950/95 px-4 text-[11px] font-black uppercase tracking-wider text-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.25)] backdrop-blur-xl"
        >
          <Crown className="h-4 w-4" />
          Painel Master
        </button>
      )}
    </div>
  );
};

export default MainLayout;
