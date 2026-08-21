import type { AppState } from '../types';

const STORAGE_KEY = 'crmfut_local_state_v12';

export const defaultInitialState: AppState = {
  isLoggedIn: false,
  tenantId: null,
  saasPlan: 'basico',
  role: 'ADM',
  currentFormat: 'Fut5',
  currentTeamCount: 2,
  selectedPlayerIds: [],
  formedTeams: [],
  currentActiveMatchStats: null,
  customTeamNames: ['Brasil', 'Portugal', 'Japão', 'Uruguai'],
  teamColors: ['#ff0055', '#00f0ff', '#ff9900', '#00ff88'],
  teamCollapsedState: {},
  modalCategory: 'mensalista',
  selectedMonth: 'Agosto',
  monthlyPaymentsByMonth: { 'Agosto': {} },
  expensesList: [],
  announcements: [
    { id: '1', title: 'Pagamento de Mensalidades Atrasado', content: 'Favor realizar a quitação até o dia 15.', type: 'GRAVE' },
    { id: '2', title: 'Novo Horário do Racha', content: 'A pelada começará pontualmente às 20:30.', type: 'IMPORTANTE' }
  ],
  players: [
    { id: '1', name: 'André Silva', nickname: 'Lima', position: 'atacante', category: 'mensalista', value: 60, matches: 0, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 },
    { id: '2', name: 'Jonathan Calleri', nickname: 'J.', position: 'atacante', category: 'diarista', value: 20, matches: 0, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 },
    { id: '3', name: 'Diego Costa', nickname: 'Trator', position: 'meia', category: 'mensalista', value: 60, matches: 0, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 },
    { id: '4', name: 'Filipe Luís', nickname: 'Tático', position: 'zagueiro', category: 'mensalista', value: 60, matches: 0, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 },
    { id: '5', name: 'Gabriel Barbosa', nickname: 'Gabigol', position: 'zagueiro', category: 'diarista', value: 20, matches: 0, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 },
    { id: '6', name: 'Pedro Geromel', nickname: 'Mestre', position: 'goleiro', category: 'diarista', value: 20, matches: 0, goals: 0, assists: 0, yellowCards: 0, blueCards: 0, redCards: 0 }
  ],
  history: [],
  defaultMensalistaVal: 60,
  defaultDiaristaVal: 20,
};

export const localStorageService = {
  loadState: (): AppState => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load state", e);
    }
    return JSON.parse(JSON.stringify(defaultInitialState));
  },
  
  saveState: (state: AppState): void => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Failed to save state", e);
    }
  },

  clearState: (): void => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error("Failed to clear state", e);
    }
  }
};
