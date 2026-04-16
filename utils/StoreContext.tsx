import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { AppStore } from './types';
import { defaultStore, loadStore, saveStore } from './store';

type Action =
  | { type: 'LOAD'; payload: AppStore }
  | { type: 'UPDATE'; payload: Partial<AppStore> };

function reducer(state: AppStore, action: Action): AppStore {
  switch (action.type) {
    case 'LOAD':
      return action.payload;
    case 'UPDATE':
      return { ...state, ...action.payload };
    default:
      return state;
  }
}

interface StoreContextType {
  store: AppStore;
  update: (patch: Partial<AppStore>) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, dispatch] = useReducer(reducer, defaultStore());

  useEffect(() => {
    loadStore().then((s) => dispatch({ type: 'LOAD', payload: s }));
  }, []);

  function update(patch: Partial<AppStore>) {
    const next = { ...store, ...patch };
    dispatch({ type: 'UPDATE', payload: patch });
    saveStore(next);
  }

  return (
    <StoreContext.Provider value={{ store, update }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
