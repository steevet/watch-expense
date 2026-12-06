// import { STORAGE_KEY } from '../constants';
// import type { AppState } from '../types';

// /**
//  * Persistence boundary. The app only talks to this interface, so swapping
//  * localStorage for a REST API later means writing one new adapter.
//  */
// export interface StorageAdapter {
//   load(): AppState | null;
//   save(state: AppState): void;
// }

// export function isAppState(value: unknown): value is AppState {
//   if (!value || typeof value !== 'object') return false;
//   const v = value as Partial<AppState>;
//   return (
//     v.version === 1 &&
//     Array.isArray(v.transactions) &&
//     Array.isArray(v.goals) &&
//     !!v.budgets &&
//     typeof v.budgets === 'object'
//   );
// }

// export const localStorageAdapter: StorageAdapter = {
//   load() {
//     try {
//       const raw = localStorage.getItem(STORAGE_KEY);
//       if (!raw) return null;
//       const parsed: unknown = JSON.parse(raw);
//       return isAppState(parsed) ? parsed : null;
//     } catch (error) {
//       console.warn('Could not read saved data; starting fresh.', error);
//       return null;
//     }
//   },
//   save(state) {
//     try {
//       localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
//     } catch (error) {
//       console.warn('Could not save data to localStorage.', error);
//     }
//   },
// };

import type { AppState } from '../types';
import { api, ApiError } from './api';

/**
 * Persistence boundary. The store only talks to this interface, so where
 * data lives (an API today) can change without touching the views.
 */
export interface StorageAdapter {
  load(): Promise<AppState>;
  save(state: AppState): Promise<void>;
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

/** Loads and saves the signed-in user's data through the Watch Expense API. */
export const apiStorage: StorageAdapter = {
  async load() {
    const data = await api<unknown>('/data');
    if (!isAppState(data)) throw new Error('The server sent data in an unexpected format');
    return data;
  },

  async save(state) {
    try {
      await api<{ savedAt: string }>('/data', { method: 'PUT', body: state });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        throw new Error('Your session has expired. Reload the page and log in to keep saving.', {
          cause: error,
        });
      }
      throw error;
    }
  },
};