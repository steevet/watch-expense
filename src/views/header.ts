import { monthsWithData } from '../lib/finance';
import { store } from '../state/store';
import { addMonths, currentMonth, monthLong } from '../utils/date';
import { qs } from '../utils/dom';
import type { View } from './view';

export const headerView: View = {
  mount() {
    qs('#month-prev').addEventListener('click', () =>
      store.setMonth(addMonths(store.selectedMonth, -1)),
    );
    qs('#month-next').addEventListener('click', () =>
      store.setMonth(addMonths(store.selectedMonth, 1)),
    );
  },

  render(state, month) {
    // Allow browsing forward to this month, or to the latest month with data if later.
    const latest = [currentMonth(), ...monthsWithData(state.transactions)].sort().at(-1) ?? month;
    qs('#month-label').textContent = monthLong(month);
    qs<HTMLButtonElement>('#month-next').disabled = month >= latest;
  },
};
