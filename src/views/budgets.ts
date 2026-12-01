import { budgetValue } from '../components/templates';
import { EXPENSE_CATEGORIES } from '../constants';
import { budgetStatus, summarizeMonth } from '../lib/finance';
import { store } from '../state/store';
import { monthLong } from '../utils/date';
import { debounce, qs } from '../utils/dom';
import { formatMoney } from '../utils/format';
import type { View } from './view';

const TOTAL = 'Total';

/** Rows are built once so limit inputs keep focus while the bars update. */
function buildRows(): string {
  const rows = EXPENSE_CATEGORIES.map(
    (cat) => `<div class="budget-row budget-row--editable" data-row="${cat}">
      <span class="budget-row__name">${cat}</span>
      <div class="track"><i class="track__fill"></i></div>
      <span class="budget-row__value"></span>
      <label class="budget-row__input">
        <span class="sr-only">Monthly limit for ${cat}</span>
        <input type="number" min="0" step="10" inputmode="decimal" id="limit-${cat}" data-category="${cat}" />
      </label>
    </div>`,
  );
  rows.push(`<div class="budget-row budget-row--editable budget-row--total" data-row="${TOTAL}">
    <span class="budget-row__name">${TOTAL}</span>
    <div class="track"><i class="track__fill"></i></div>
    <span class="budget-row__value"></span>
    <span class="budget-row__input"></span>
  </div>`);
  return rows.join('');
}

function updateRow(name: string, spent: number, limit: number): void {
  const row = qs(`[data-row="${name}"]`);
  const status = budgetStatus(spent, limit);
  const fill = qs('.track__fill', row);
  fill.style.width = `${status.fillPct}%`;
  fill.classList.toggle('track__fill--over', status.isOver);
  qs('.track', row).classList.toggle('track--unlimited', !limit);
  qs('.budget-row__value', row).innerHTML = budgetValue(status);

  const input = row.querySelector('input');
  if (input && document.activeElement !== input) input.value = limit ? String(limit) : '';
}

const saveLimit = debounce((category: string, value: number) => {
  store.commit(
    (state) => {
      state.budgets[category] = value;
    },
    { undoable: false },
  );
}, 250);

export const budgetsView: View = {
  mount() {
    const container = qs('#budget-rows');
    container.innerHTML = buildRows();
    container.addEventListener('input', (event) => {
      const input = event.target as HTMLInputElement;
      const category = input.dataset.category;
      if (!category) return;
      saveLimit(category, Math.max(0, Number.parseFloat(input.value) || 0));
    });
  },

  render(state, month) {
    const { byCategory } = summarizeMonth(state.transactions, month);
    let totalLimit = 0;
    let totalSpent = 0;

    for (const cat of EXPENSE_CATEGORIES) {
      const spent = byCategory[cat] ?? 0;
      const limit = state.budgets[cat] ?? 0;
      totalSpent += spent;
      totalLimit += limit;
      updateRow(cat, spent, limit);
    }
    updateRow(TOTAL, totalSpent, totalLimit);

    qs('#budgets-title').textContent = `Budgets for ${monthLong(month)}`;
    const status = !totalLimit
      ? 'Type a limit for each category to start.'
      : totalSpent > totalLimit
        ? `Spending is ${formatMoney(totalSpent - totalLimit)} over the total.`
        : `${formatMoney(totalLimit - totalSpent)} of it is still unspent.`;
    qs('#budgets-summary').textContent =
      `Monthly limits total ${formatMoney(totalLimit)}. ${status}`;
  },
};
