const PARTICLES = new Set(['de', 'do', 'da', 'dos', 'das', 'se']);

const COMMON_FORMS: Record<string, string> = {
  joao: 'joão',
  jose: 'josé',
  sao: 'são',
};

export const formatFullName = (value: string): string => {
  const normalized = value.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!normalized) return '';

  return normalized
    .split(' ')
    .map((part, index) => {
      const lower = part.toLowerCase();
      const base = COMMON_FORMS[lower] ?? lower;
      if (index > 0 && PARTICLES.has(lower)) return base;
      return base.charAt(0).toUpperCase() + base.slice(1);
    })
    .join(' ');
};

export const formatPhoneBR = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

export const phoneToE164 = (value: string): string | null => {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 11) return null;
  return `+55${digits}`;
};
