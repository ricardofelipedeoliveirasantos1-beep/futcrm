import type { MatchFormat } from '../types';

export const MATCH_FORMATS: MatchFormat[] = ['Fut5', 'Fut7', 'Fut11'];

export interface GameFormatOption {
  id: MatchFormat;
  title: string;
  subtitle: string;
  playersPerTeam: string;
}

export const GAME_FORMAT_OPTIONS: GameFormatOption[] = [
  {
    id: 'Fut5',
    title: 'FUT 5',
    subtitle: 'Futebol Society / Salão',
    playersPerTeam: '5 jogadores por time (1 goleiro + 4 de linha)',
  },
  {
    id: 'Fut7',
    title: 'FUT 7',
    subtitle: 'Futebol Society',
    playersPerTeam: '7 jogadores por time (1 goleiro + 6 de linha)',
  },
  {
    id: 'Fut11',
    title: 'FUT 11',
    subtitle: 'Futebol de Campo',
    playersPerTeam: '11 jogadores por time (1 goleiro + 10 de linha)',
  },
];

export function isMatchFormat(value: unknown): value is MatchFormat {
  return value === 'Fut5' || value === 'Fut7' || value === 'Fut11';
}

export function getGameFormatTitle(format: MatchFormat | null | undefined): string {
  const option = GAME_FORMAT_OPTIONS.find((opt) => opt.id === format);
  return option ? option.title : 'FUT 7';
}
