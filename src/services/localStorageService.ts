import type { AppState } from '../types';

const STORAGE_KEY = 'crmfut_local_state_v14';

export const defaultInitialState: AppState = {
  isLoggedIn: false,
  tenantId: null,
  saasPlan: 'premium',
  role: 'ADM',
  currentFormat: 'Fut7',
  currentTeamCount: 2,
  selectedPlayerIds: [],
  formedTeams: [],
  currentActiveMatchStats: null,
  customTeamNames: ['Time 1', 'Time 2', 'Time 3', 'Time 4'],
  teamColors: ['#ff0055', '#00f0ff', '#ff9900', '#00ff88'],
  teamCollapsedState: {},
  modalCategory: 'mensalista',
  selectedMonth: 'Outubro 2026',
  monthlyPaymentsByMonth: { 'Outubro 2026': {} },
  expensesList: [],
  announcements: [],
  players: [],
  history: [],
  defaultMensalistaVal: 50,
  defaultDiaristaVal: 20,
};

export const localStorageService = {
  loadState: (): AppState => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...JSON.parse(JSON.stringify(defaultInitialState)), ...JSON.parse(saved) };
      }
    } catch (e) {
      console.error('Failed to load state', e);
    }
    return JSON.parse(JSON.stringify(defaultInitialState));
  },

  saveState: (state: AppState): void => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save state', e);
    }
  },

  clearState: (): void => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to clear state', e);
    }
  },
};
