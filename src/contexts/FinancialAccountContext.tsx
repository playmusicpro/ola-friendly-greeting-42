import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { FinancialContext } from '@/types/statementImport';

type FinancialAccountContextValue = {
  account: FinancialContext;
  setAccount: (account: FinancialContext) => void;
};

const defaultValue: FinancialAccountContextValue = { account: 'career', setAccount: () => {} };
const FinancialAccountContext = createContext<FinancialAccountContextValue>(defaultValue);
const storageKey = (userId?: string) => `playpro-financial-account:${userId ?? 'guest'}`;
const readAccount = (userId?: string): FinancialContext => {
  if (typeof window === 'undefined') return 'career';
  return window.localStorage.getItem(storageKey(userId)) === 'personal' ? 'personal' : 'career';
};

export function FinancialAccountProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [account, setAccountState] = useState<FinancialContext>(() => readAccount(userId));

  useEffect(() => { setAccountState(readAccount(userId)); }, [userId]);

  const setAccount = useCallback((next: FinancialContext) => {
    setAccountState(next);
    if (typeof window !== 'undefined') window.localStorage.setItem(storageKey(userId), next);
  }, [userId]);

  const value = useMemo(() => ({ account, setAccount }), [account, setAccount]);
  return <FinancialAccountContext.Provider value={value}>{children}</FinancialAccountContext.Provider>;
}

export const useFinancialAccount = () => useContext(FinancialAccountContext);
