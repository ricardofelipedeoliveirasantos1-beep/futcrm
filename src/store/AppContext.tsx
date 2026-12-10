import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { AppState } from '../types';
import { localStorageService } from '../services/localStorageService';

interface AppContextType {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  updateState: (updates: Partial<AppState>) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => localStorageService.loadState());

  useEffect(() => {
    localStorageService.saveState(state);
  }, [state]);

  const updateState = useCallback((updates: Partial<AppState>) => {
    setState((prev) => {
      let hasChange = false;
      for (const key in updates) {
        if (updates[key as keyof AppState] !== prev[key as keyof AppState]) {
          hasChange = true;
          break;
        }
      }
      if (!hasChange) return prev;
      return { ...prev, ...updates };
    });
  }, []);

  const value = useMemo(() => ({ state, setState, updateState }), [state, updateState]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
