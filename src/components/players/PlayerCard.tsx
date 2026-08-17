import React from 'react';
import type { Player } from '../../types';
import clsx from 'clsx';

interface PlayerCardProps {
  player: Player;
  onEdit: (player: Player) => void;
  onDelete: (id: string) => void;
  canEdit?: boolean;
}

const DEFAULT_PLAYER_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

export const getPositionBadgeStyle = (pos: string) => {
  const p = (pos || '').toLowerCase();
  if (p === 'goleiro') return 'text-amber-400 bg-amber-500/10 border border-amber-500/30';
  if (p === 'lateral') return 'text-orange-400 bg-orange-500/10 border border-orange-500/30';
  if (p === 'zagueiro') return 'text-red-400 bg-red-500/10 border border-red-500/30';
  if (p === 'volante') return 'text-emerald-500 bg-emerald-950 border border-emerald-800';
  if (p === 'meia') return 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/30';
  if (p === 'atacante') return 'text-blue-400 bg-blue-500/10 border border-blue-500/30';
  return 'text-slate-300 bg-slate-800 border border-white/10';
};

const PlayerCard: React.FC<PlayerCardProps> = ({ player, onEdit, onDelete, canEdit = true }) => {
  const isMensalista = player.category === 'mensalista';
  
  return (
    <div className="neon-card p-3 rounded-2xl flex items-center justify-between border-l-2 relative overflow-hidden group hover:bg-dark-800 transition" 
         style={{ borderLeftColor: isMensalista ? '#00ff88' : '#ff9900' }}>
      
      <div className="flex items-center gap-3">
        <img src={player.photo_url || DEFAULT_PLAYER_PHOTO} alt="Foto" className="w-12 h-12 rounded-full object-cover border border-white/10" />
        <div>
          <p className="font-black text-sm text-white leading-tight">{player.name}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">{player.nickname}</span>
            <span className={clsx("text-[9px] px-1.5 py-0.5 rounded uppercase font-black", getPositionBadgeStyle(player.position || ''))}>
              {player.position}
            </span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="text-right hidden sm:block mr-2">
          <span className={clsx("text-[9px] font-black uppercase", isMensalista ? "text-neon-green" : "text-neon-orange")}>
            {player.category}
          </span>
          <p className="text-xs font-bold text-white">
            {isMensalista ? '-' : `R$ ${(player.daily_value || 0).toFixed(2).replace('.', ',')}`}
          </p>
        </div>
        
        {canEdit && (
          <>
            <button onClick={() => onEdit(player)} className="w-8 h-8 rounded-full bg-dark-800 border border-white/10 flex items-center justify-center text-neon-cyan hover:bg-neon-cyan/20 transition cursor-pointer">
              <i className="fa-solid fa-pen text-xs"></i>
            </button>
            <button onClick={() => onDelete(player.id)} className="w-8 h-8 rounded-full bg-dark-800 border border-white/10 flex items-center justify-center text-neon-red hover:bg-neon-red/20 transition cursor-pointer">
              <i className="fa-solid fa-trash text-xs"></i>
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default PlayerCard;
