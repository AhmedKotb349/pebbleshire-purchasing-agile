import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ROLES, initialState } from './lib/logic.js';

const KEY = 'pebbleshire-purchasing-state';
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : initialState();
  } catch {
    return initialState();
  }
}

export function AppProvider({ children }) {
  const [state, setState] = useState(load);
  const [role, setRole] = useState(ROLES[1]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable */
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const run = useCallback(
    (fn, ...args) => {
      const r = fn(state, ...args);
      if (r.error) {
        setToast({ type: 'error', text: r.error });
        return r;
      }
      if (r.state) setState(r.state);
      if (r.message) setToast({ type: r.level === 'warn' ? 'warn' : 'ok', text: r.message });
      return r;
    },
    [state],
  );

  const reset = () => {
    setState(initialState());
    setToast({ type: 'ok', text: 'Sample data restored' });
  };

  return <Ctx.Provider value={{ state, run, role, setRole, toast, reset }}>{children}</Ctx.Provider>;
}
