import { HEALTH_WEIGHTS, SAVINGS_RATE_TARGET } from '../constants';
import type {
  AppState,
  BudgetStatus,
  GoalPlan,
  HealthScore,
  MonthSummary,
  SavingsGoal,
  Transaction,
} from '../types';
import { currentMonth, monthsBetween, today } from '../utils/date';
import { formatPercent } from '../utils/format';
import { clamp } from '../utils/math';

/** Totals for one YYYY-MM month. */
export function summarizeMonth(transactions: readonly Transaction[], month: string): MonthSummary {
  const summary: MonthSummary = {
    income: 0,
    spending: 0,
    net: 0,
    savingsRate: 0,
    count: 0,
    byCategory: {},
    bySource: {},
  };

  for (const tx of transactions) {
    if (!tx.date.startsWith(month)) continue;
    summary.count += 1;
    if (tx.kind === 'income') {
      summary.income += tx.amount;
      summary.bySource[tx.category] = (summary.bySource[tx.category] ?? 0) + tx.amount;
    } else {
      summary.spending += tx.amount;
      summary.byCategory[tx.category] = (summary.byCategory[tx.category] ?? 0) + tx.amount;
    }
  }

  summary.net = summary.income - summary.spending;
  summary.savingsRate = summary.income ? summary.net / summary.income : 0;
  return summary;
}

/** Sorted list of YYYY-MM months that have at least one transaction. */
export function monthsWithData(transactions: readonly Transaction[]): string[] {
  return [...new Set(transactions.map((tx) => tx.date.slice(0, 7)))].sort();
}

/** The month to open on: this month if it has data, otherwise the latest month that does. */
export function defaultMonth(transactions: readonly Transaction[], now = currentMonth()): string {
  const months = monthsWithData(transactions);
  return months.includes(now) ? now : (months.at(-1) ?? now);
}

export function budgetStatus(spent: number, limit: number): BudgetStatus {
  return {
    spent,
    limit,
    fillPct: limit > 0 ? Math.min(spent / limit, 1) * 100 : 0,
    isOver: limit > 0 && spent > limit,
    remaining: limit - spent,
  };
}

export function goalPlan(goal: SavingsGoal, now = today()): GoalPlan {
  const remaining = goal.target - goal.saved;
  const monthsLeft = Math.max(1, monthsBetween(now, goal.due));
  const status = remaining <= 0 ? 'funded' : goal.due < now ? 'overdue' : 'active';
  return {
    progress: goal.target > 0 ? clamp(goal.saved / goal.target, 0, 1) : 0,
    remaining,
    perMonth: Math.max(remaining, 0) / monthsLeft,
    status,
  };
}

/**
 * 0–100 score for a month:
 *  - savings rate (50): full marks at SAVINGS_RATE_TARGET or better
 *  - budgets kept (35): share of limited categories that stayed within their limit
 *  - goal progress (15): average funding across all goals
 */
export function healthScore(state: Readonly<AppState>, month: string): HealthScore {
  const summary = summarizeMonth(state.transactions, month);
  const limited = Object.entries(state.budgets).filter(([, limit]) => limit > 0);
  const within = limited.filter(([cat, limit]) => (summary.byCategory[cat] ?? 0) <= limit).length;
  const goalProgress = state.goals.length
    ? state.goals.reduce((sum, goal) => sum + goalPlan(goal).progress, 0) / state.goals.length
    : 0;

  const savings = summary.income
    ? clamp(summary.savingsRate / SAVINGS_RATE_TARGET, 0, 1) * HEALTH_WEIGHTS.savings
    : 0;
  const budgets = limited.length ? (within / limited.length) * HEALTH_WEIGHTS.budgets : 0;
  const goals = goalProgress * HEALTH_WEIGHTS.goals;

  return {
    score: Math.round(savings + budgets + goals),
    components: [
      {
        label: 'Savings rate',
        points: savings,
        max: HEALTH_WEIGHTS.savings,
        detail: summary.income
          ? `${formatPercent(summary.savingsRate)} of income kept; ${formatPercent(SAVINGS_RATE_TARGET)} earns full marks`
          : 'No income logged this month',
      },
      {
        label: 'Budgets kept',
        points: budgets,
        max: HEALTH_WEIGHTS.budgets,
        detail: limited.length
          ? `${within} of ${limited.length} categories stayed within their limit`
          : 'No budget limits set',
      },
      {
        label: 'Goal progress',
        points: goals,
        max: HEALTH_WEIGHTS.goals,
        detail: state.goals.length
          ? `Goals are ${formatPercent(goalProgress)} funded on average`
          : 'No savings goals yet',
      },
    ],
  };
}

export function healthLabel(score: number): string {
  if (score >= 80) return 'Strong';
  if (score >= 60) return 'Steady';
  if (score >= 40) return 'Stretched';
  return 'At risk';
}
