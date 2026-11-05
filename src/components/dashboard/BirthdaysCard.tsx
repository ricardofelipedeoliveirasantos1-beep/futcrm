import React, { useState } from 'react';
import { Cake, Calendar, ChevronRight, Eye, Sparkles } from 'lucide-react';
import type { Player } from '../../types';
import clsx from 'clsx';

interface BirthdaysCardProps {
  players: Player[];
}

export const BirthdaysCard: React.FC<BirthdaysCardProps> = ({ players }) => {
  const [showAll, setShowAll] = useState(false);

  // Get current month string (e.g. "Agosto")
  const today = new Date();
  const monthsPT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const currentMonthName = monthsPT[today.getMonth()];
  const currentMonthIndex = today.getMonth();

  // Helper to parse ISO string safely
  const parseDateStr = (dateStr: string) => {
    // Basic yyyy-mm-dd parsing to avoid timezone issues
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length >= 3) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
    return new Date(dateStr);
  };

  // Filter players who have birthdays this month
  const birthdayPlayers = players.filter((p) => {
    if (!p.birth_date) return false;
    const date = parseDateStr(p.birth_date);
    return date.getMonth() === currentMonthIndex;
  });

  // Sort by upcoming day in the month
  birthdayPlayers.sort((a, b) => {
    const dayA = parseDateStr(a.birth_date!).getDate();
    const dayB = parseDateStr(b.birth_date!).getDate();
    return dayA - dayB;
  });

  const visiblePlayers = showAll ? birthdayPlayers : birthdayPlayers.slice(0, 4);

  const getAge = (birthDate: string) => {
    const date = parseDateStr(birthDate);
    let age = today.getFullYear() - date.getFullYear();
    const m = today.getMonth() - date.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < date.getDate())) {
      age--;
    }
    return age;
  };
  
  const isBirthdayToday = (birthDate: string) => {
    const date = parseDateStr(birthDate);
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth();
  };

  const formatDate = (dateStr: string) => {
    const date = parseDateStr(dateStr);
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${d}/${m}`;
  };

  return (
    <div className="flex flex-col items-center">
      <div className="w-full rounded-2xl bg-[#121214] border border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)] overflow-hidden relative">
        
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl" />
        
        {/* Header */}
        <div className="p-5 flex justify-between items-start relative z-10">
          <div>
            <h2 className="text-lg md:text-xl font-black text-white flex items-center gap-2">
              <Cake className="w-5 h-5 text-blue-400" />
              Aniversariantes do Mês
            </h2>
            <p className="text-blue-400 font-bold mt-0.5">{currentMonthName}</p>
          </div>
          <Sparkles className="w-8 h-8 text-blue-500/40 animate-pulse" />
        </div>

        {/* List */}
        <div className="px-5 pb-5 flex flex-col gap-3 relative z-10">
          {birthdayPlayers.length === 0 ? (
            <div className="text-center py-6 text-slate-400 font-medium bg-[#18181b] rounded-xl border border-white/5">
              Nenhum aniversariante neste mês 🎂
            </div>
          ) : (
            visiblePlayers.map((player) => {
              const isTodayBday = isBirthdayToday(player.birth_date!);
              const age = getAge(player.birth_date!);
              const photo = player.photo_url || (player as any).photo || ("https://ui-avatars.com/api/?name=" + encodeURIComponent(player.name) + "&background=random");

              return (
                <div
                  key={player.id}
                  className={clsx(
                    "flex items-center gap-3 p-3 rounded-xl transition-all relative overflow-hidden",
                    isTodayBday 
                      ? "bg-amber-500/10 border border-amber-500/30" 
                      : "bg-[#18181b] border border-white/5"
                  )}
                >
                  {/* Today Highlight Overlay */}
                  {isTodayBday && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,1)]" />
                  )}

                  {/* Avatar */}
                  <div className={clsx(
                    "w-12 h-12 rounded-full overflow-hidden flex-shrink-0 relative",
                    isTodayBday ? "border-2 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]" : "border border-white/10 bg-dark-950"
                  )}>
                    <img 
                      src={photo} 
                      alt={player.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-bold text-white text-sm truncate max-w-[130px] sm:max-w-[200px]">
                        {player.name}
                      </span>
                      {isTodayBday && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          🎉 HOJE
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(player.birth_date!)}
                    </div>
                  </div>

                  {/* Age */}
                  <div className={clsx(
                    "flex items-center gap-1.5 text-sm font-black flex-shrink-0",
                    isTodayBday ? "text-amber-400" : "text-slate-300"
                  )}>
                    <Cake className="w-3.5 h-3.5 opacity-70" />
                    {age} anos
                  </div>
                </div>
              );
            })
          )}
          
          {/* Ver todos button */}
          {birthdayPlayers.length > 4 && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="mt-2 w-full py-2.5 rounded-xl border border-blue-500/30 bg-blue-500/5 hover:bg-blue-500/10 text-blue-400 font-bold text-sm transition flex items-center justify-center gap-2"
            >
              {showAll ? 'Mostrar menos' : `Ver todos (${birthdayPlayers.length})`}
              <ChevronRight className={clsx("w-4 h-4 transition-transform", showAll && "rotate-90")} />
            </button>
          )}
        </div>
      </div>

      {/* Visitor Badge */}
      <div className="mt-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-900 border border-blue-500/20 text-[10px] text-blue-400 font-bold shadow-sm">
        <Eye className="w-3 h-3" />
        Visível para visitantes
      </div>
    </div>
  );
};
