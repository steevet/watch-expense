import { MONTH_NAMES } from '../constants';

const pad = (n: number): string => String(n).padStart(2, '0');

/** Local date as YYYY-MM-DD. */
export const toISODate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const today = (): string => toISODate(new Date());

/** Current month as YYYY-MM. */
export const currentMonth = (): string => today().slice(0, 7);

export const isISODate = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Shift a YYYY-MM month by `delta` months. */
export function addMonths(month: string, delta: number): string {
  const [year, mon] = month.split('-').map(Number);
  const index = year * 12 + (mon - 1) + delta;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** Whole months from `from` to `to` (both YYYY-MM or YYYY-MM-DD). */
export function monthsBetween(from: string, to: string): number {
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4));
  const months = Number(to.slice(5, 7)) - Number(from.slice(5, 7));
  return years * 12 + months;
}

/** "November" from YYYY-MM or YYYY-MM-DD. */
export const monthName = (value: string): string => MONTH_NAMES[Number(value.slice(5, 7)) - 1];

/** "Nov" */
export const monthShort = (value: string): string => monthName(value).slice(0, 3);

/** "November 2026" */
export const monthLong = (value: string): string => `${monthName(value)} ${value.slice(0, 4)}`;

/** "Nov 13" from YYYY-MM-DD. */
export const formatDay = (date: string): string =>
  `${monthShort(date)} ${Number(date.slice(8, 10))}`;
