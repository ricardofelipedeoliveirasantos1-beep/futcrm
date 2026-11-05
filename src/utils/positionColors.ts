export const POSITION_COLORS: Record<string, { text: string; selected: string; border: string }> = {
  goleiro: { text: 'text-amber-400', selected: 'bg-amber-400/10 border-amber-400/30', border: 'border-amber-400/30' },
  'fixo (zaga)': { text: 'text-red-500', selected: 'bg-red-500/10 border-red-500/30', border: 'border-red-500/30' },
  fixo: { text: 'text-red-500', selected: 'bg-red-500/10 border-red-500/30', border: 'border-red-500/30' },
  zaga: { text: 'text-red-500', selected: 'bg-red-500/10 border-red-500/30', border: 'border-red-500/30' },
  zagueiro: { text: 'text-red-500', selected: 'bg-red-500/10 border-red-500/30', border: 'border-red-500/30' },
  lateral: { text: 'text-orange-500', selected: 'bg-orange-500/10 border-orange-500/30', border: 'border-orange-500/30' },
  volante: { text: 'text-purple-500', selected: 'bg-purple-500/10 border-purple-500/30', border: 'border-purple-500/30' },
  meia: { text: 'text-fuchsia-400', selected: 'bg-fuchsia-400/10 border-fuchsia-400/30', border: 'border-fuchsia-400/30' },
  ala: { text: 'text-sky-400', selected: 'bg-sky-400/10 border-sky-400/30', border: 'border-sky-400/30' },
  atacante: { text: 'text-blue-500', selected: 'bg-blue-500/10 border-blue-500/30', border: 'border-blue-500/30' },
  pivo: { text: 'text-pink-400', selected: 'bg-pink-400/10 border-pink-400/30', border: 'border-pink-400/30' },
  'pivô': { text: 'text-pink-400', selected: 'bg-pink-400/10 border-pink-400/30', border: 'border-pink-400/30' }
};

export const isGoalkeeper = (pos?: string | null): boolean => {
  if (!pos) return false;
  const p = pos.toLowerCase().trim();
  return p === 'goleiro' || p === 'gk' || p === 'gol' || p === 'goalkeeper';
};

export const getPositionLabel = (pos?: string | null): string => {
  if (!pos) return 'Sem posição';
  const p = pos.toLowerCase().trim();
  if (p === 'fixo' || p === 'fixo (zaga)' || p === 'zaga') return 'Fixo (Zaga)';
  if (p === 'pivo' || p === 'pivô') return 'Pivô';
  if (p === 'goleiro') return 'Goleiro';
  if (p === 'zagueiro') return 'Zagueiro';
  if (p === 'meia') return 'Meia';
  if (p === 'ala') return 'Ala';
  if (p === 'atacante') return 'Atacante';
  if (p === 'lateral') return 'Lateral';
  if (p === 'volante') return 'Volante';
  return pos.charAt(0).toUpperCase() + pos.slice(1);
};

export const getAvailablePositionsForFormat = (fmt: string = 'Fut7'): { id: string; label: string }[] => {
  if (fmt === 'Fut5') {
    return [
      { id: 'goleiro', label: 'Goleiro' },
      { id: 'fixo (zaga)', label: 'Fixo (Zaga)' },
      { id: 'ala', label: 'Ala' },
      { id: 'pivo', label: 'Pivô' },
    ];
  }
  if (fmt === 'Fut7') {
    return [
      { id: 'goleiro', label: 'Goleiro' },
      { id: 'zagueiro', label: 'Zagueiro' },
      { id: 'meia', label: 'Meia' },
      { id: 'atacante', label: 'Atacante' },
    ];
  }
  // Fut11: exatamente 6 posições oficiais (Goleiro, Zagueiro, Lateral, Volante, Meia, Atacante)
  return [
    { id: 'goleiro', label: 'Goleiro' },
    { id: 'zagueiro', label: 'Zagueiro' },
    { id: 'lateral', label: 'Lateral' },
    { id: 'volante', label: 'Volante' },
    { id: 'meia', label: 'Meia' },
    { id: 'atacante', label: 'Atacante' },
  ];
};

export const getPositionStyle = (pos?: string | null) => {
  const key = pos?.toLowerCase().trim() || 'goleiro';
  return POSITION_COLORS[key] || { text: 'text-slate-400', selected: 'bg-slate-400/10 border-slate-400/30', border: 'border-slate-400/30' };
};
