// What one page asks another to show: the contract to open on Review, the window on Renewals, a sheet to open.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface DeskState {
  focus: string | null;
  setFocus: (id: string | null) => void;
  window: '30' | '60' | '90' | 'all';
  setWindow: (value: '30' | '60' | '90' | 'all') => void;
  openContract: string | null;
  setOpenContract: (id: string | null) => void;
}

const Context = createContext<DeskState | null>(null);

export function DeskStateProvider({ children }: { children: ReactNode }) {
  const [focus, setFocus] = useState<string | null>(null);
  const [window, setWindow] = useState<'30' | '60' | '90' | 'all'>('60');
  const [openContract, setOpenContract] = useState<string | null>(null);
  const value = useMemo(() => ({ focus, setFocus, window, setWindow, openContract, setOpenContract }), [focus, window, openContract]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useDeskState(): DeskState {
  const value = useContext(Context);
  if (!value) throw new Error('useDeskState needs DeskStateProvider');
  return value;
}
