import { barRow, emptyState } from '../components/templates';
import { TREND_MONTHS } from '../constants';
import { summarizeMonth } from '../lib/finance';
import { addMonths, formatDay, monthLong, monthName } from '../utils/date';
import { qs } from '../utils/dom';
import {
  escapeHtml,
  formatMoney,
  formatMoneyExact,
  formatPercent,
  pluralize,
} from '../utils/format';
import { startIncomeEntry } from './transactions';
import type { View } from './view';

export const incomeView: View = {
  mount() {
    qs('#log-income').addEventListener('click', startIncomeEntry);
  },

  render(state, month) {
    const summary = summarizeMonth(state.transactions, month);

    // Average over recent months that had any income.
    const recentIncomes = Array.from(
      { length: TREND_MONTHS },
      (_, i) => summarizeMonth(state.transactions, addMonths(month, -i)).income,
    ).filter((income) => income > 0);
    const average = recentIncomes.length
      ? recentIncomes.reduce((sum, v) => sum + v, 0) / recentIncomes.length
      : 0;

    const sources = Object.entries(summary.bySource).sort((a, b) => b[1] - a[1]);
    const top = sources[0];

    qs('#income-title').textContent = summary.income
      ? `${formatMoney(summary.income)} came in during ${monthName(month)}`
      : `No income logged for ${monthLong(month)}`;

    qs('#income-summary').textContent = [
      recentIncomes.length
        ? `Average over the last ${pluralize(recentIncomes.length, 'month')} with income: ${formatMoney(average)}.`
        : '',
      top
        ? `${top[0]} made up ${formatPercent(top[1] / summary.income)} of this month's funding.`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    qs('#income-sources').innerHTML = sources.length
      ? sources.map(([name, value]) => barRow(name, value, top[1])).join('')
      : emptyState('Nothing yet. Log a paycheque or other funding.');

    const entries = state.transactions
      .filter((t) => t.kind === 'income' && t.date.startsWith(month))
      .sort((a, b) => b.date.localeCompare(a.date));

    qs('#income-table tbody').innerHTML = entries
      .map(
        (t) => `<tr>
          <td data-label="Date">${formatDay(t.date)}</td>
          <td data-label="Note">${escapeHtml(t.note || '—')}</td>
          <td data-label="Source">${escapeHtml(t.category)}</td>
          <td data-label="Amount" class="num is-income">+${formatMoneyExact(t.amount)}</td>
        </tr>`,
      )
      .join('');
    qs('#income-empty').hidden = entries.length > 0;
  },
};
