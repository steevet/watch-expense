import { STORAGE_KEY } from '../constants';
import type { AppState } from '../types';

/**
 * Persistence boundary. The app only talks to this interface, so swapping
 * localStorage for a REST API later means writing one new adapter.
 */
export interface StorageAdapter {
  load(): AppState | null;
  save(state: AppState): void;
}

export function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AppState>;
  return (
    v.version === 1 &&
    Array.isArray(v.transactions) &&
    Array.isArray(v.goals) &&
    !!v.budgets &&
    typeof v.budgets === 'object'
  );
}

export const localStorageAdapter: StorageAdapter = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isAppState(parsed) ? parsed : null;
    } catch (error) {
      console.warn('Could not read saved data; starting fresh.', error);
      return null;
    }
  },
  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Could not save data to localStorage.', error);
    }
  },
};
