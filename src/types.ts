export type TransactionKind = 'expense' | 'income';

export interface Transaction {
  id: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  kind: TransactionKind;
  /** Expense category or income source */
  category: string;
  amount: number;
  note: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  /** ISO date, YYYY-MM-DD */
  due: string;
}

/** Monthly spending limit per expense category. */
export type Budgets = Record<string, number>;

export interface AppState {
  version: 1;
  isSample: boolean;
  transactions: Transaction[];
  budgets: Budgets;
  goals: SavingsGoal[];
}

export interface MonthSummary {
  income: number;
  spending: number;
  net: number;
  /** Share of income kept, 0 when there is no income. */
  savingsRate: number;
  count: number;
  byCategory: Record<string, number>;
  bySource: Record<string, number>;
}

export interface HealthComponent {
  label: string;
  points: number;
  max: number;
  detail: string;
}

export interface HealthScore {
  score: number;
  components: HealthComponent[];
}

export interface BudgetStatus {
  spent: number;
  limit: number;
  /** Track fill, 0–100. */
  fillPct: number;
  isOver: boolean;
  /** Negative when over budget. */
  remaining: number;
}

export type GoalStatus = 'funded' | 'overdue' | 'active';

export interface GoalPlan {
  /** 0–1 */
  progress: number;
  remaining: number;
  perMonth: number;
  status: GoalStatus;
}
