import { monthsWithData } from '../lib/finance';
import { logOut } from '../services/auth';
import { store, type SaveStatus } from '../state/store';
import { addMonths, currentMonth, monthLong } from '../utils/date';
import { qs } from '../utils/dom';
import type { View } from './view';

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: 'Saved',
  saving: 'Saving…',
  error: 'Not saved',
};

/** Show who is signed in, in the header. */
export function setSignedInUser(email: string): void {
  qs('#account-email').textContent = email;
}

export const headerView: View = {
  mount() {
    qs('#month-prev').addEventListener('click', () =>
      store.setMonth(addMonths(store.selectedMonth, -1)),
    );
    qs('#month-next').addEventListener('click', () =>
      store.setMonth(addMonths(store.selectedMonth, 1)),
    );

    const status = qs('#save-status');
    store.onStatus((next) => {
      status.textContent = STATUS_TEXT[next];
      status.classList.toggle('is-bad', next === 'error');
    });

    qs('#logout').addEventListener('click', async () => {
      await store.saveNow(); // don't lose the last few seconds of changes
      await logOut();
      location.reload(); // simplest way to clear everything from memory
    });
  },

  render(state, month) {
    // Allow browsing forward to this month, or to the latest month with data if later.
    const latest = [currentMonth(), ...monthsWithData(state.transactions)].sort().at(-1) ?? month;
    qs('#month-label').textContent = monthLong(month);
    qs<HTMLButtonElement>('#month-next').disabled = month >= latest;
  },
};