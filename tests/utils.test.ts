import { describe, expect, it } from 'vitest';
import { transactionsToCsv } from '../src/utils/csv';
import { addMonths, formatDay, monthLong, monthsBetween, toISODate } from '../src/utils/date';
import { escapeHtml, formatMoney, formatSigned, pluralize } from '../src/utils/format';
import { niceStep } from '../src/utils/math';

describe('date utils', () => {
  it('adds and subtracts months across year boundaries', () => {
    expect(addMonths('2026-11', 1)).toBe('2026-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-06', -18)).toBe('2024-12');
  });

  it('counts months between dates', () => {
    expect(monthsBetween('2026-12-01', '2027-06-30')).toBe(6);
    expect(monthsBetween('2026-12', '2026-12')).toBe(0);
  });

  it('formats months and days', () => {
    expect(monthLong('2026-11')).toBe('November 2026');
    expect(formatDay('2026-11-03')).toBe('Nov 3');
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('format utils', () => {
  it('formats money without a negative zero', () => {
    expect(formatMoney(1240.4)).toBe('$1,240');
    expect(formatMoney(-0.2)).toBe('$0');
  });

  it('signs amounts with a true minus', () => {
    expect(formatSigned(120)).toBe('+$120');
    expect(formatSigned(-45)).toBe('−$45');
  });

  it('pluralizes', () => {
    expect(pluralize(1, 'month')).toBe('1 month');
    expect(pluralize(3, 'month')).toBe('3 months');
  });

  it('escapes HTML', () => {
    expect(escapeHtml('<b>"Tom & Jerry\'s"</b>')).toBe(
      '&lt;b&gt;&quot;Tom &amp; Jerry&#39;s&quot;&lt;/b&gt;',
    );
  });
});

describe('niceStep', () => {
  it('rounds to 1, 2 or 5 × 10ⁿ', () => {
    expect(niceStep(730)).toBe(1000);
    expect(niceStep(180)).toBe(200);
    expect(niceStep(41)).toBe(50);
    expect(niceStep(0)).toBe(1);
  });
});

describe('transactionsToCsv', () => {
  it('sorts by date and quotes cells that need it', () => {
    const csv = transactionsToCsv([
      {
        id: 'b',
        date: '2026-11-02',
        kind: 'expense',
        category: 'Dining',
        amount: 12.5,
        note: 'Tacos, "al pastor"',
      },
      {
        id: 'a',
        date: '2026-11-01',
        kind: 'income',
        category: 'Paycheque',
        amount: 1640,
        note: '',
      },
    ]);
    expect(csv.split('\n')).toEqual([
      'date,type,category,amount,note',
      '2026-11-01,income,Paycheque,1640.00,',
      '2026-11-02,expense,Dining,12.50,"Tacos, ""al pastor"""',
    ]);
  });
});
