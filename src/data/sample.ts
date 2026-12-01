import type { AppState, Transaction, TransactionKind } from '../types';
import { createRandom, roundCents } from '../utils/math';

const SAMPLE_MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

/**
 * Six months of believable student-budget data.
 * Seeded, so the sample looks the same on every load.
 */
export function createSampleState(seed = 20261): AppState {
  const random = createRandom(seed);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const anyDay = () => 1 + Math.floor(random() * 28);

  const transactions: Transaction[] = [];
  let nextId = 1;

  const add = (
    date: string,
    kind: TransactionKind,
    category: string,
    amount: number,
    note: string,
  ) =>
    transactions.push({
      id: `s_${nextId++}`,
      date,
      kind,
      category,
      amount: roundCents(amount),
      note,
    });

  for (const month of SAMPLE_MONTHS) {
    const day = (d: number) => `${month}-${String(d).padStart(2, '0')}`;

    // Income
    add(day(13), 'income', 'Paycheque', 1640, 'Biweekly pay');
    add(day(27), 'income', 'Paycheque', 1640, 'Biweekly pay');
    if (random() < 0.55) {
      add(
        day(18),
        'income',
        'Freelance',
        150 + Math.round(random() * 5) * 50,
        'Freelance data project',
      );
    }
    if (month === '2026-09') add(day(4), 'income', 'Scholarship', 1000, 'Fall term scholarship');

    // Fixed costs
    add(day(1), 'expense', 'Rent', 1450, 'Condo rent');
    add(day(2), 'expense', 'Transport', 156, 'TTC monthly pass');
    add(day(8), 'expense', 'Utilities', 65, 'Internet');
    add(day(20), 'expense', 'Utilities', 42, 'Phone plan');
    add(day(9), 'expense', 'Entertainment', 11.99, 'Spotify');

    // Variable costs
    for (const d of [3, 10, 17, 24]) {
      add(
        day(d),
        'expense',
        'Groceries',
        62 + random() * 48,
        pick(['No Frills', 'Loblaws', 'FreshCo', 'Farm Boy']),
      );
    }
    const meals = 3 + Math.floor(random() * 4);
    for (let i = 0; i < meals; i++) {
      add(
        day(anyDay()),
        'expense',
        'Dining',
        14 + random() * 30,
        pick(['Pho with friends', 'Coffee', 'Pizza night', 'Sushi', 'Burrito bowl', 'Brunch']),
      );
    }
    const purchases = 1 + Math.floor(random() * 2);
    for (let i = 0; i < purchases; i++) {
      add(
        day(anyDay()),
        'expense',
        'Shopping',
        25 + random() * 95,
        pick(['Uniqlo', 'Amazon order', 'Winners', 'Indigo books']),
      );
    }
    if (random() < 0.7) {
      add(
        day(anyDay()),
        'expense',
        'Entertainment',
        18 + random() * 40,
        pick(['Movie tickets', 'Raptors game', 'Concert']),
      );
    }
    if (random() < 0.45) add(day(anyDay()), 'expense', 'Health', 15 + random() * 35, 'Pharmacy');
    if (random() < 0.5) add(day(anyDay()), 'expense', 'Other', 32, 'Haircut');

    if (month === '2026-11') {
      add(day(22), 'expense', 'Dining', 86, 'Birthday dinner');
      add(day(28), 'expense', 'Shopping', 149, 'Winter boots');
    }
  }

  return {
    version: 1,
    isSample: true,
    transactions,
    budgets: {
      Rent: 1450,
      Groceries: 380,
      Dining: 160,
      Transport: 160,
      Utilities: 110,
      Shopping: 180,
      Entertainment: 80,
      Health: 60,
      Other: 60,
    },
    goals: [
      { id: 'g_1', name: 'Emergency fund', target: 6000, saved: 3850, due: '2027-06-30' },
      { id: 'g_2', name: 'New laptop', target: 2200, saved: 960, due: '2027-03-31' },
      { id: 'g_3', name: 'Grad trip', target: 3000, saved: 620, due: '2027-08-31' },
    ],
  };
}
