import { emptyState } from '../components/templates';
import { EXPENSE_CATEGORIES, HISTORY_MONTHS } from '../constants';
import { monthsWithData, summarizeMonth } from '../lib/finance';
import { addMonths, monthLong, monthName, monthShort } from '../utils/date';
import { qs } from '../utils/dom';
import { escapeHtml, formatMoney, formatPercent, formatSigned, pluralize } from '../utils/format';
import type { View } from './view';

export const historyView: View = {
  mount() {},

  render(state, month) {
    const rows = monthsWithData(state.transactions)
      .slice(-HISTORY_MONTHS)
      .map((m) => ({ month: m, ...summarizeMonth(state.transactions, m) }));

    // Headline
    if (!rows.length) {
      qs('#history-title').textContent = 'No history yet';
      qs('#history-summary').textContent = 'Months appear here once you log transactions.';
    } else {
      const totalSpent = rows.reduce((sum, r) => sum + r.spending, 0);
      const totalIncome = rows.reduce((sum, r) => sum + r.income, 0);
      const totalNet = rows.reduce((sum, r) => sum + r.net, 0);
      const highest = rows.reduce((a, r) => (r.spending > a.spending ? r : a));
      const lowest = rows.reduce((a, r) => (r.spending < a.spending ? r : a));

      qs('#history-title').textContent =
        `Spending averaged ${formatMoney(totalSpent / rows.length)} a month over ${pluralize(rows.length, 'month')}`;
      qs('#history-summary').textContent =
        `Highest was ${monthName(highest.month)} at ${formatMoney(highest.spending)}; ` +
        `lowest was ${monthName(lowest.month)} at ${formatMoney(lowest.spending)}. ` +
        `Overall you kept ${totalIncome ? formatPercent(totalNet / totalIncome) : '0%'} of your income.`;
    }

    // Month-by-month table, newest first
    const maxSpent = Math.max(1, ...rows.map((r) => r.spending));
    qs('#history-table tbody').innerHTML = rows
      .map((r, i) => {
        const previous = rows[i - 1];
        const change = previous ? r.spending - previous.spending : null;
        return `<tr${r.month === month ? ' class="is-current"' : ''}>
          <td data-label="Month">${monthLong(r.month)}</td>
          <td data-label="Income" class="num">${formatMoney(r.income)}</td>
          <td data-label="Spent" class="num">${formatMoney(r.spending)}<span class="mini-bar" style="width:${(r.spending / maxSpent) * 100}%"></span></td>
          <td data-label="Net" class="num${r.net < 0 ? ' is-bad' : ''}">${formatSigned(r.net)}</td>
          <td data-label="Saved" class="num">${r.income ? formatPercent(r.savingsRate) : '—'}</td>
          <td data-label="Spending change" class="num">${change === null ? '—' : `<span class="${change > 0 ? 'is-bad' : ''}">${formatSigned(change)}</span>`}</td>
        </tr>`;
      })
      .reverse()
      .join('');

    // Category comparison: selected month against the one before
    const prevMonth = addMonths(month, -1);
    const before = summarizeMonth(state.transactions, prevMonth).byCategory;
    const after = summarizeMonth(state.transactions, month).byCategory;
    const categories = [
      ...new Set([...EXPENSE_CATEGORIES, ...Object.keys(before), ...Object.keys(after)]),
    ].filter((cat) => before[cat] || after[cat]);
    const scale = Math.max(1, ...categories.map((c) => Math.max(before[c] ?? 0, after[c] ?? 0)));

    qs('#compare-title').textContent =
      `${monthName(month)} against ${monthName(prevMonth)}, by category`;
    qs('#compare-legend').innerHTML =
      `<span><i class="compare-legend__dot compare-legend__dot--prev"></i>${monthShort(prevMonth)}</span>` +
      `<span><i class="compare-legend__dot compare-legend__dot--curr"></i>${monthShort(month)}</span>`;

    qs('#compare-rows').innerHTML = categories.length
      ? categories
          .map((cat) => {
            const a = ((before[cat] ?? 0) / scale) * 100;
            const b = ((after[cat] ?? 0) / scale) * 100;
            const delta = (after[cat] ?? 0) - (before[cat] ?? 0);
            return `<div class="compare-row">
              <span class="budget-row__name">${escapeHtml(cat)}</span>
              <div class="dumbbell">
                <span class="dumbbell__span" style="left:${Math.min(a, b)}%;width:${Math.abs(b - a)}%"></span>
                <span class="dumbbell__prev" style="left:${a}%"></span>
                <span class="dumbbell__curr" style="left:${b}%"></span>
              </div>
              <span class="num${delta > 0 ? ' is-bad' : ''}">${formatSigned(delta)}</span>
            </div>`;
          })
          .join('')
      : emptyState('No spending in these two months.');
  },
};
