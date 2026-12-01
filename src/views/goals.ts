import { emptyState, goalCard } from '../components/templates';
import { summarizeMonth } from '../lib/finance';
import { store } from '../state/store';
import { isISODate, monthName, toISODate } from '../utils/date';
import { qs } from '../utils/dom';
import { formatMoney, formatMoneyExact, pluralize } from '../utils/format';
import { createId } from '../utils/id';
import { roundCents } from '../utils/math';
import type { View } from './view';

function contribute(goalId: string): void {
  const goal = store.current.goals.find((g) => g.id === goalId);
  const input = document.getElementById(`contribute-${goalId}`) as HTMLInputElement | null;
  const amount = Number.parseFloat(input?.value ?? '');
  if (!goal || !amount) {
    input?.focus();
    return;
  }
  store.commit(
    (state) => {
      const target = state.goals.find((g) => g.id === goalId);
      if (target) target.saved = Math.max(0, roundCents(target.saved + amount));
    },
    {
      message:
        amount > 0
          ? `Added ${formatMoneyExact(amount)} to ${goal.name}`
          : `Took out ${formatMoneyExact(-amount)} from ${goal.name}`,
    },
  );
}

function deleteGoal(goalId: string): void {
  const goal = store.current.goals.find((g) => g.id === goalId);
  if (!goal) return;
  store.commit(
    (state) => {
      state.goals = state.goals.filter((g) => g.id !== goalId);
    },
    { message: `Deleted goal ${goal.name}` },
  );
}

function handleCreate(event: SubmitEvent): void {
  event.preventDefault();
  const name = qs<HTMLInputElement>('#goal-name').value.trim();
  const target = Number.parseFloat(qs<HTMLInputElement>('#goal-target').value);
  const saved = Number.parseFloat(qs<HTMLInputElement>('#goal-saved').value) || 0;
  const due = qs<HTMLInputElement>('#goal-due').value;
  const error = qs('#goal-error');

  const problem = !name
    ? ['Give the goal a name.', '#goal-name']
    : !(target > 0)
      ? ['Enter a target above zero.', '#goal-target']
      : !isISODate(due)
        ? ['Pick a target date.', '#goal-due']
        : null;
  if (problem) {
    error.textContent = problem[0];
    qs(problem[1]).focus();
    return;
  }

  error.textContent = '';
  store.commit(
    (state) => {
      state.goals.push({ id: createId('g'), name, target, saved: Math.max(0, saved), due });
    },
    { message: `Added goal ${name}` },
  );
  qs<HTMLFormElement>('#goal-form').reset();
  qs<HTMLInputElement>('#goal-due').value = defaultDueDate();
}

/** Six months from today. */
const defaultDueDate = (): string => {
  const date = new Date();
  date.setMonth(date.getMonth() + 6);
  return toISODate(date);
};

export const goalsView: View = {
  mount() {
    qs<HTMLInputElement>('#goal-due').value = defaultDueDate();
    qs<HTMLFormElement>('#goal-form').addEventListener('submit', handleCreate);

    const list = qs('#goal-list');
    list.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      const add = target.closest<HTMLElement>('[data-contribute]');
      const remove = target.closest<HTMLElement>('[data-delete-goal]');
      if (add?.dataset.contribute) contribute(add.dataset.contribute);
      if (remove?.dataset.deleteGoal) deleteGoal(remove.dataset.deleteGoal);
    });
    list.addEventListener('keydown', (event) => {
      const input = event.target as HTMLElement;
      if (event.key === 'Enter' && input.matches('.goal-card__contribute input')) {
        event.preventDefault();
        (input.nextElementSibling as HTMLButtonElement | null)?.click();
      }
    });
  },

  render(state, month) {
    const { goals } = state;
    const saved = goals.reduce((sum, g) => sum + g.saved, 0);
    const target = goals.reduce((sum, g) => sum + g.target, 0);
    const remaining = Math.max(target - saved, 0);
    const pace = summarizeMonth(state.transactions, month).net;

    qs('#goals-title').textContent = goals.length
      ? `${formatMoney(saved)} saved toward ${pluralize(goals.length, 'goal')}`
      : 'No savings goals yet';

    let summary = goals.length
      ? `${formatMoney(remaining)} still to go.`
      : 'Add a goal to track what you are saving for.';
    if (goals.length && pace > 0 && remaining > 0) {
      const months = Math.ceil(remaining / pace);
      summary += ` If you keep saving at ${monthName(month)}'s pace of ${formatMoney(pace)} a month, that's about ${pluralize(months, 'month')}.`;
    }
    qs('#goals-summary').textContent = summary;

    qs('#goal-list').innerHTML = goals.length
      ? goals.map((goal) => goalCard(goal, true)).join('')
      : emptyState('Your goals will appear here.');
  },
};
