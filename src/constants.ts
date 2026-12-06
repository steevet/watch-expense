export const EXPENSE_CATEGORIES = [
  'Rent',
  'Groceries',
  'Dining',
  'Transport',
  'Utilities',
  'Shopping',
  'Entertainment',
  'Health',
  'Other',
] as const;

export const INCOME_SOURCES = ['Paycheque', 'Freelance', 'Scholarship', 'Gift', 'Other'] as const;

export const VIEWS = ['overview', 'transactions', 'budgets', 'income', 'goals', 'history'] as const;
export type ViewName = (typeof VIEWS)[number];

//Local storage key for saving the app state. The value is a JSON string of the AppState object.
// export const STORAGE_KEY = 'watch-expense:v1';
/** Wait this long after the last change before saving, so quick edits go out as one request. */
export const SAVE_DELAY_MS = 600;

/** Savings rate that earns full marks in the health score. */
export const SAVINGS_RATE_TARGET = 0.2;

/** Points per health-score component; they sum to 100. */
export const HEALTH_WEIGHTS = {
  savings: 50,
  budgets: 35,
  goals: 15,
} as const;

export const TREND_MONTHS = 6;
export const HISTORY_MONTHS = 12;
export const OVERVIEW_BUDGET_ROWS = 6;
export const TOAST_DURATION_MS = 6000;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
