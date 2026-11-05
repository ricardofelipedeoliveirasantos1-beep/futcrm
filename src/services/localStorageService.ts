import type { AppState } from '../types';

const STORAGE_KEY = 'crmfut_local_state_v14';

export const defaultInitialState: AppState = {
  isLoggedIn: false,
  tenantId: null,
  saasPlan: 'basico',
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
        const parsed = JSON.parse(saved);
        // Migração suave do valor padrão antigo de 60 para o oficial de 50
        if (parsed.defaultMensalistaVal === 60 || !parsed.defaultMensalistaVal) {
          parsed.defaultMensalistaVal = 50;
        }
        if (!parsed.defaultDiaristaVal) {
          parsed.defaultDiaristaVal = 20;
        }
        if (!parsed.selectedMonth || parsed.selectedMonth === 'Agosto') {
          parsed.selectedMonth = 'Outubro 2026';
        }
        // Se houver jogadores demo antigos salvos em cache local com contagem desatualizada, redefinir para sincronizar
        if (parsed.players && Array.isArray(parsed.players) && parsed.players.some((p: any) => p.id?.startsWith('dev-'))) {
          const mensCount = parsed.players.filter((p: any) => (p.category || '').toLowerCase().trim() === 'mensalista').length;
          if (mensCount !== 22) {
            parsed.players = [];
          }
        }
        return parsed;
      }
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
