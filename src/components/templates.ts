import { goalPlan } from '../lib/finance';
import type { BudgetStatus, SavingsGoal } from '../types';
import { monthShort } from '../utils/date';
import { escapeHtml, formatMoney, formatPercent } from '../utils/format';

/** Small HTML builders shared across views. Every user value is escaped. */

export const emptyState = (message: string): string =>
  `<p class="empty-state">${escapeHtml(message)}</p>`;

export function track(fillPct: number, isOver = false): string {
  return `<div class="track"><i class="track__fill${isOver ? ' track__fill--over' : ''}" style="width:${fillPct}%"></i></div>`;
}

export function budgetValue(status: BudgetStatus): string {
  const note = !status.limit
    ? 'No limit set'
    : status.isOver
      ? `${formatMoney(-status.remaining)} over`
      : `${formatMoney(status.remaining)} left`;
  return `${formatMoney(status.spent)} <span class="muted">of ${status.limit ? formatMoney(status.limit) : '—'}</span><small class="${status.isOver ? 'is-over' : ''}">${note}</small>`;
}

export function budgetRow(category: string, status: BudgetStatus): string {
  return `<div class="budget-row">
    <span class="budget-row__name">${escapeHtml(category)}</span>
    ${track(status.fillPct, status.isOver)}
    <span class="budget-row__value">${budgetValue(status)}</span>
  </div>`;
}

/** A plain bar row: label, bar scaled to `max`, value. */
export function barRow(label: string, value: number, max: number): string {
  return `<div class="budget-row">
    <span class="budget-row__name">${escapeHtml(label)}</span>
    ${track(max ? (value / max) * 100 : 0)}
    <span class="budget-row__value">${formatMoney(value)}</span>
  </div>`;
}

export function kpi(label: string, valueHtml: string, changeHtml: string): string {
  return `<div class="kpi">
    <div class="kpi__label">${label}</div>
    <div class="kpi__value">${valueHtml}</div>
    <div class="kpi__change">${changeHtml}</div>
  </div>`;
}

export function goalCard(goal: SavingsGoal, editable: boolean): string {
  const plan = goalPlan(goal);
  const id = escapeHtml(goal.id);
  const name = escapeHtml(goal.name);

  const line =
    plan.status === 'funded'
      ? 'Fully funded'
      : plan.status === 'overdue'
        ? `Target date passed · ${formatMoney(plan.remaining)} to go`
        : `By ${monthShort(goal.due)} ${goal.due.slice(0, 4)} · ${formatMoney(plan.perMonth)} a month to get there`;

  const controls = editable
    ? `<div class="goal-card__contribute">
        <label class="sr-only" for="contribute-${id}">Amount to add to ${name}</label>
        <input id="contribute-${id}" type="number" step="10" inputmode="decimal" placeholder="Amount" />
        <button class="btn" type="button" data-contribute="${id}">Add</button>
        <button class="icon-btn" type="button" data-delete-goal="${id}">Delete</button>
      </div>`
    : '';

  return `<article class="goal-card">
    <div class="goal-card__head"><h3>${name}</h3><span class="muted">${formatPercent(plan.progress)}</span></div>
    <div class="goal-card__amount">${formatMoney(goal.saved)} <span>of ${formatMoney(goal.target)}</span></div>
    ${track(plan.progress * 100)}
    <p class="muted">${line}</p>
    ${controls}
  </article>`;
}
