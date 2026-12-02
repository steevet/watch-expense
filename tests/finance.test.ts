import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../src/data/emptyState';
import {
  budgetStatus,
  defaultMonth,
  goalPlan,
  healthLabel,
  healthScore,
  monthsWithData,
  summarizeMonth,
} from '../src/lib/finance';
import type { AppState, Transaction } from '../src/types';

const tx = (overrides: Partial<Transaction>): Transaction => ({
  id: 't',
  date: '2026-11-10',
  kind: 'expense',
  category: 'Groceries',
  amount: 0,
  note: '',
  ...overrides,
});

const state = (overrides: Partial<AppState> = {}): AppState => ({
  version: 1,
  transactions: [],
  budgets: {},
  goals: [],
  ...overrides,
});

describe('summarizeMonth', () => {
  const transactions = [
    tx({ kind: 'income', category: 'Paycheque', amount: 2000 }),
    tx({ category: 'Rent', amount: 1200 }),
    tx({ category: 'Groceries', amount: 300 }),
    tx({ category: 'Groceries', amount: 100, date: '2026-10-30' }),
  ];

  it('totals income, spending and net for the month only', () => {
    const s = summarizeMonth(transactions, '2026-11');
    expect(s.income).toBe(2000);
    expect(s.spending).toBe(1500);
    expect(s.net).toBe(500);
    expect(s.savingsRate).toBeCloseTo(0.25);
    expect(s.count).toBe(3);
  });

  it('groups spending by category and income by source', () => {
    const s = summarizeMonth(transactions, '2026-11');
    expect(s.byCategory).toEqual({ Rent: 1200, Groceries: 300 });
    expect(s.bySource).toEqual({ Paycheque: 2000 });
  });

  it('reports a zero savings rate when there is no income', () => {
    expect(summarizeMonth([tx({ amount: 50 })], '2026-11').savingsRate).toBe(0);
  });
});

describe('monthsWithData / defaultMonth', () => {
  const transactions = [
    tx({ date: '2026-09-01' }),
    tx({ date: '2026-07-15' }),
    tx({ date: '2026-09-20' }),
  ];

  it('lists unique months in order', () => {
    expect(monthsWithData(transactions)).toEqual(['2026-07', '2026-09']);
  });

  it('opens on the current month when it has data', () => {
    expect(defaultMonth(transactions, '2026-09')).toBe('2026-09');
  });

  it('falls back to the latest month with data', () => {
    expect(defaultMonth(transactions, '2026-12')).toBe('2026-09');
  });

  it('uses the current month when there is no data at all', () => {
    expect(defaultMonth([], '2026-12')).toBe('2026-12');
  });
});

describe('budgetStatus', () => {
  it('fills proportionally while under the limit', () => {
    expect(budgetStatus(50, 200)).toMatchObject({ fillPct: 25, isOver: false, remaining: 150 });
  });

  it('caps the fill and flags overspending', () => {
    expect(budgetStatus(250, 200)).toMatchObject({ fillPct: 100, isOver: true, remaining: -50 });
  });

  it('treats a zero limit as unlimited', () => {
    expect(budgetStatus(80, 0)).toMatchObject({ fillPct: 0, isOver: false });
  });
});

describe('goalPlan', () => {
  const goal = { id: 'g', name: 'Laptop', target: 1200, saved: 600, due: '2027-06-30' };

  it('spreads the remaining amount over the months left', () => {
    const plan = goalPlan(goal, '2026-12-01');
    expect(plan.status).toBe('active');
    expect(plan.progress).toBe(0.5);
    expect(plan.perMonth).toBe(100); // 600 over 6 months
  });

  it('marks funded and overdue goals', () => {
    expect(goalPlan({ ...goal, saved: 1200 }, '2026-12-01').status).toBe('funded');
    expect(goalPlan({ ...goal, due: '2026-11-01' }, '2026-12-01').status).toBe('overdue');
  });
});

describe('healthScore', () => {
  it('gives full marks for a 20% savings rate, all budgets kept and funded goals', () => {
    const s = state({
      transactions: [
        tx({ kind: 'income', category: 'Paycheque', amount: 1000 }),
        tx({ category: 'Groceries', amount: 800 }),
      ],
      budgets: { Groceries: 800 },
      goals: [{ id: 'g', name: 'Fund', target: 100, saved: 100, due: '2027-01-01' }],
    });
    expect(healthScore(s, '2026-11').score).toBe(100);
  });

  it('scores zero with no income, no budgets and no goals', () => {
    expect(healthScore(state(), '2026-11').score).toBe(0);
  });

  it('scales the savings component below the target rate', () => {
    const s = state({
      transactions: [
        tx({ kind: 'income', category: 'Paycheque', amount: 1000 }),
        tx({ category: 'Groceries', amount: 900 }),
      ],
    });
    const savings = healthScore(s, '2026-11').components[0];
    expect(savings.points).toBeCloseTo(25); // 10% of a 20% target → half of 50
  });

  it('labels scores in bands', () => {
    expect(healthLabel(85)).toBe('Strong');
    expect(healthLabel(65)).toBe('Steady');
    expect(healthLabel(45)).toBe('Stretched');
    expect(healthLabel(10)).toBe('At risk');
  });
});

describe('createEmptyState', () => {
  it('starts with no amounts at all', () => {
    const empty = createEmptyState();
    expect(empty.transactions).toEqual([]);
    expect(empty.budgets).toEqual({});
    expect(empty.goals).toEqual([]);
    expect(summarizeMonth(empty.transactions, '2026-12')).toMatchObject({
      income: 0,
      spending: 0,
      net: 0,
    });
    expect(healthScore(empty, '2026-12').score).toBe(0);
  });

  it('returns a fresh object each time', () => {
    const a = createEmptyState();
    a.transactions.push(tx({ amount: 10 }));
    expect(createEmptyState().transactions).toEqual([]);
  });
});
