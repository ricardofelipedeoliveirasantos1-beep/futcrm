export type UserRole = 'ADM' | 'Membro';
export type MatchFormat = 'Fut5' | 'Fut7' | 'Fut11';
export type AnnouncementType = 'GRAVE' | 'IMPORTANTE' | 'NORMAL';
export type PlayerCategory = 'mensalista' | 'diarista';
export type PlayerPosition = 
  | 'goleiro' 
  | 'fixo' 
  | 'fixo (zaga)' 
  | 'zagueiro' 
  | 'lateral' 
  | 'volante' 
  | 'meia' 
  | 'ala' 
  | 'pivo' 
  | 'atacante' 
  | string;

export interface LegacyPlayer {
  id: string;
  name: string;
  nickname: string;
  position: PlayerPosition;
  category: PlayerCategory;
  value: number;
  photo?: string;
  matches: number;
  goals: number;
  assists: number;
  yellowCards: number;
  blueCards: number;
  redCards: number;
  birth_date?: string | null;
}

export interface Player {
  id: string;
  organization_id: string;
  name: string;
  nickname: string | null;
  position: string | null;
  category: PlayerCategory | string | null;
  daily_value: number;
  photo_url: string | null;
  birth_date?: string | null;
  game_format?: MatchFormat;
  created_at: string;
  updated_at?: string;
}

export interface PlayerStats {
  playerId: string;
  goals: number;
  assists: number;
  yellowCards: number;
  blueCards: number;
  redCards: number;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  players: LegacyPlayer[];
}

export interface MatchStats {
  id: string;
  date: string;
  location?: string;
  format: MatchFormat;
  status?: 'scheduled' | 'in_progress' | 'finished';
  teams: Team[];
  playerStats: Record<string, PlayerStats>;
  placements: Record<string, number>; // teamId -> position
  diaristaPayments?: Record<string, number>;
  totalPlayers?: number;
  diaristasCount?: number;
  diaristasTotalValue?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Expense {
  id: string;
  date: string;
  description: string;
  category: string;
  value: number;
  paid: boolean;
  month: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: AnnouncementType;
  organization_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface MonthlyPayment {
  playerId: string;
  paid: boolean;
  paymentDate?: string;
}

export interface SystemSettings {
  customTeamNames: string[];
  teamColors: string[];
}

export interface AppState {
  isLoggedIn: boolean;
  tenantId: string | null;
  saasPlan: string;
  role: UserRole;
  currentFormat: MatchFormat;
  currentTeamCount: number;
  selectedPlayerIds: string[];
  formedTeams: Team[];
  currentActiveMatchStats: MatchStats | null;
  customTeamNames: string[];
  teamColors: string[];
  teamCollapsedState: Record<string, boolean>;
  modalCategory: PlayerCategory;
  selectedMonth: string;
  monthlyPaymentsByMonth: Record<string, Record<string, boolean | { paid: boolean; value?: number; date?: string }>>;
  expensesList: Expense[];
  announcements: Announcement[];
  players: LegacyPlayer[];
  history: MatchStats[];
  defaultMensalistaVal: number;
  defaultDiaristaVal: number;
}
