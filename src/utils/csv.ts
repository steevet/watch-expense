import type { Transaction } from '../types';

const escapeCell = (value: string): string =>
  /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

/** Transactions as CSV, oldest first. */
export function transactionsToCsv(transactions: readonly Transaction[]): string {
  const header = 'date,type,category,amount,note';
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((tx) =>
      [tx.date, tx.kind, escapeCell(tx.category), tx.amount.toFixed(2), escapeCell(tx.note)].join(
        ',',
      ),
    );
  return [header, ...rows].join('\n');
}
