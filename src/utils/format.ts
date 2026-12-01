const wholeDollars = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  maximumFractionDigits: 0,
});

const exactDollars = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });

/** "$1,240" (rounded; never "-$0") */
export const formatMoney = (amount: number): string => wholeDollars.format(Math.round(amount) || 0);

/** "$1,240.50" */
export const formatMoneyExact = (amount: number): string => exactDollars.format(amount);

/** "+$120" / "−$45" */
export const formatSigned = (amount: number): string =>
  `${amount < 0 ? '−' : '+'}${formatMoney(Math.abs(amount))}`;

/** 0.256 → "26%" */
export const formatPercent = (ratio: number): string => `${Math.round(ratio * 100)}%`;

/** "1 month" / "3 months" */
export const pluralize = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escape user-provided text before it goes into an HTML string. */
export const escapeHtml = (value: unknown): string =>
  String(value).replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);
