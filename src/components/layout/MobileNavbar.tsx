import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';

const MobileNavbar: React.FC = () => {
  const location = useLocation();
  const navItems = [
    { to: '/dashboard', emoji: '🏠', label: 'Dashboard' },
    { to: '/players', emoji: '👤', label: 'Jogador' },
    { to: '/matches', emoji: '⚽', label: 'Partida' },
    { to: '/ranking', emoji: '🏆', label: 'Ranking' },
    { to: '/finance', emoji: '💰', label: 'Financeiro' },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 px-2 pb-[env(safe-area-inset-bottom,16px)] pt-2 bg-dark-950/80 backdrop-blur-xl border-t border-white/10 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
      <div className="flex justify-between items-end max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.to);
          const isCenter = item.label === 'Partida';
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={() => clsx("relative flex flex-col items-center justify-end w-full pb-1 gap-1 transition-transform duration-150 transform-gpu active:scale-95 cursor-pointer select-none")}
            >
              <div className={clsx(
                "flex items-center justify-center rounded-full bg-dark-900 transition-all duration-200 transform-gpu relative",
                isCenter ? "w-11 h-11" : "w-[38px] h-[38px]",
                isActive ? "border border-white shadow-[0_0_15px_rgba(255,255,255,0.4)] scale-110 -translate-y-1" : "border border-white/20 shadow-[0_0_5px_rgba(255,255,255,0.05)]",
                isCenter && isActive && "shadow-[0_0_20px_rgba(255,255,255,0.6)] border-white border-[1.5px]"
              )}>
                <span className={clsx("leading-none filter drop-shadow-md", isCenter ? "text-xl" : "text-lg", !isActive && "opacity-80 grayscale-[20%]")} style={{ textShadow: isActive ? '0 0 10px rgba(255,255,255,0.5)' : 'none' }}>
                  {item.emoji}
                </span>
              </div>
              <span className={clsx("text-[9px] font-bold tracking-wide transition-colors duration-200", isActive ? "text-white" : "text-slate-400")}>{item.label}</span>
              {isActive && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />}
            </NavLink>
          );
        })}
      </div>
    </div>
  );
};

export default MobileNavbar;
