import type { AppState } from '../types';

/** What a new user starts with: no transactions, no budget limits, no goals. */
export function createEmptyState(): AppState {
  return {
    version: 1,
    transactions: [],
    budgets: {},
    goals: [],
  };
}
