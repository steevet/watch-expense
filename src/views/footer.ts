import { createEmptyState } from '../data/emptyState';
import { store } from '../state/store';
import type { AppState } from '../types';
import { currentMonth } from '../utils/date';
import { qs } from '../utils/dom';
import type { View } from './view';

const hasData = (state: Readonly<AppState>): boolean =>
  state.transactions.length > 0 ||
  state.goals.length > 0 ||
  Object.values(state.budgets).some((limit) => limit > 0);

export const footerView: View = {
  mount() {
    qs('#clear-all').addEventListener('click', () => {
      store.commit(() => createEmptyState(), {
        message: 'Cleared all transactions, budgets and goals',
      });
      store.setMonth(currentMonth());
    });
  },

  render(state) {
    // Nothing to clear on a fresh start.
    qs('#clear-all').hidden = !hasData(state);
  },
};
