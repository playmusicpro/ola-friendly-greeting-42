import { useSyncExternalStore } from 'react';
import type { FinancePeriod } from '@/lib/financialPeriod';

const KEY = 'playpro-finance-period';
const EVENT = 'playpro-finance-period-change';
const read = (): FinancePeriod => {
  try { const value = localStorage.getItem(KEY); return value === 'month' || value === 'quarter' ? value : 'all'; }
  catch { return 'all'; }
};
const subscribe = (listener: () => void) => {
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', listener);
  return () => { window.removeEventListener(EVENT, listener); window.removeEventListener('storage', listener); };
};
export function useFinancePeriod() {
  const period = useSyncExternalStore(subscribe, read, () => 'all' as const);
  const setPeriod = (value: FinancePeriod) => {
    try { localStorage.setItem(KEY, value); } catch { return; }
    window.dispatchEvent(new Event(EVENT));
  };
  return { period, setPeriod };
}