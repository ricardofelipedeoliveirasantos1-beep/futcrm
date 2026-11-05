import React from 'react';
import type { Player } from '../../types';
import clsx from 'clsx';
import { Power, MoreVertical } from 'lucide-react';
import { POSITION_COLORS, getPositionLabel, isGoalkeeper } from '../../utils/positionColors';

interface PlayerCardProps {
  player: Player;
  onEdit: (player: Player) => void;
  onToggleCategory?: (player: Player) => void;
  canEdit?: boolean;
}

export const getPositionBadgeStyle = (pos: string) => {
  const p = (pos || '').toLowerCase();
  if (POSITION_COLORS[p]) {
    return `${POSITION_COLORS[p].text} ${POSITION_COLORS[p].selected}`;
  }
  return 'text-slate-300 bg-slate-800 border border-white/10';
};

const PlayerCard: React.FC<PlayerCardProps> = ({ player, onEdit, onToggleCategory, canEdit = true }) => {
  const isGoleiro = isGoalkeeper(player.position);
  const catNormalized = (player.category || '').toLowerCase().trim();
  const isMensalista = catNormalized === 'mensalista';
  const isDiarista = catNormalized === 'diarista';
  const isDesligado = !isGoleiro && !isMensalista && !isDiarista;

  // Avatar: foto real > pravatar (avatar realista gerado)
  const hasRealPhoto = player.photo_url && player.photo_url !== 'TEST_DATA';
  const photoUrl = hasRealPhoto
    ? player.photo_url!
    : `https://i.pravatar.cc/200?u=${encodeURIComponent(player.id || player.name)}`;
  const accent = isGoleiro ? '#f59e0b' : isMensalista ? '#00ff88' : isDiarista ? '#ff0055' : '#64748b';
  const categoryLabel = isGoleiro ? 'OFF / ISENTO' : isMensalista ? 'MENSALISTA' : isDiarista ? 'DIARISTA' : 'DESLIGADO';

  return (
    <div
      className={clsx(
        'w-full flex items-center mb-3 transition-all',
        'bg-[#0d0d14] rounded-2xl',
        'border border-white/[0.04] hover:border-white/[0.08]',
        isDesligado && 'opacity-60 grayscale-[0.3]',
      )}
      style={{ padding: '12px 14px 12px 14px', gap: 12 }}
    >
      {/* 1. FOTO */}
      <img
        src={photoUrl}
        alt={player.name}
        className={clsx(
          "rounded-full object-cover shrink-0 border-2",
          POSITION_COLORS[player.position?.toLowerCase() || '']?.border || "border-white/[0.08]"
        )}
        style={{
          width: 56,
          height: 56,
        }}
      />

      {/* 2. NOME + POSIÇÃO + CATEGORIA */}
      <div className="flex-1 min-w-0 pr-2 flex flex-col justify-center">
        <p
          className="text-white truncate"
          style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}
        >
          {player.name}
        </p>
        <p
          translate="no"
          className={clsx("truncate capitalize font-bold", POSITION_COLORS[player.position?.toLowerCase() || '']?.text || "text-slate-400")}
          style={{ fontSize: 13, marginTop: 1 }}
        >
          {getPositionLabel(player.position)}
        </p>
        <p
          className="truncate uppercase"
          style={{ fontSize: 10, fontWeight: 800, color: accent, marginTop: 3, letterSpacing: '0.06em' }}
        >
          {categoryLabel}
        </p>
      </div>

      {/* 3. AÇÕES (POWER + MENU) */}
      <div className="shrink-0 flex items-center gap-2 ml-auto">
        {/* POWER */}
        <button
          onClick={() => canEdit && onToggleCategory && onToggleCategory(player)}
          disabled={!canEdit}
          title={isGoleiro ? "Goleiro — Isenção automática permanente (OFF / ISENTO)" : "Alternar Categoria"}
          className={clsx(
            'flex items-center justify-center transition-all',
            canEdit ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed',
          )}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            border: `1px solid ${accent}`,
            background: isGoleiro
              ? 'rgba(245,158,11,0.08)'
              : isMensalista
                ? 'rgba(0,255,136,0.06)'
                : isDiarista
                  ? 'rgba(255,0,85,0.06)'
                  : 'rgba(100,116,139,0.06)',
            boxShadow: isDesligado ? 'none' : `0 0 14px ${accent}33`,
          }}
        >
          <Power size={18} strokeWidth={2.5} style={{ color: accent }} />
        </button>

        {/* MENU 3 PONTOS */}
        <button
          onClick={() => canEdit && onEdit(player)}
          disabled={!canEdit}
          className="flex items-center justify-center text-slate-400 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: '#15151f',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <MoreVertical size={20} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
};

export default PlayerCard;
