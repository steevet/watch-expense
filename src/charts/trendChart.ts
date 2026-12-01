import { monthShort } from '../utils/date';
import { formatSigned } from '../utils/format';
import { niceStep } from '../utils/math';

export interface TrendPoint {
  month: string;
  income: number;
  spending: number;
}

const NARROW_WIDTH = 520;

/** "$2.5k" style axis labels. */
const compactDollars = (value: number): string =>
  value >= 1000 ? `$${Number((value / 1000).toFixed(1))}k` : `$${value}`;

/**
 * Draws spending as a solid area and income as a line, at the SVG's real
 * pixel size. The last point is the selected month and gets a highlight
 * band plus a net annotation. Call again on resize.
 */
export function drawTrendChart(svg: SVGSVGElement, points: readonly TrendPoint[]): void {
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  if (!width || !height || points.length < 2) return;

  const last = points.length - 1;
  const peak = Math.max(100, ...points.map((p) => Math.max(p.income, p.spending)));
  const step = niceStep(peak / 4);
  const yMax = Math.ceil(peak / step) * step;

  const margin = { top: 26, right: 8, bottom: 30, left: width < NARROW_WIDTH ? 40 : 54 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const inset = innerWidth * 0.07;
  const bandWidth = ((innerWidth - 2 * inset) / last) * 0.62;

  const x = (i: number) => margin.left + inset + (i * (innerWidth - 2 * inset)) / last;
  const y = (value: number) => margin.top + innerHeight * (1 - value / yMax);

  const parts: string[] = [];

  // Highlight the selected (last) month.
  parts.push(
    `<rect class="chart__band" x="${x(last) - bandWidth / 2}" y="${margin.top - 20}" width="${bandWidth}" height="${innerHeight + 20}"/>`,
  );

  // Gridlines and y-axis labels.
  for (let value = 0; value <= yMax + 1e-6; value += step) {
    parts.push(
      `<line class="chart__grid" x1="${margin.left}" x2="${width - margin.right}" y1="${y(value)}" y2="${y(value)}"/>`,
      `<text x="${margin.left - 8}" y="${y(value) + 4}" text-anchor="end">${compactDollars(value)}</text>`,
    );
  }

  // Spending area.
  const area = points.map((p, i) => `L${x(i)},${y(p.spending)}`).join(' ');
  parts.push(`<path class="chart__area" d="M${x(0)},${y(0)} ${area} L${x(last)},${y(0)} Z"/>`);

  // Income line.
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.income)}`).join(' ');
  parts.push(`<path class="chart__line" d="${line}"/>`);

  // Dots and month labels.
  points.forEach((p, i) => {
    parts.push(
      `<circle class="chart__dot" cx="${x(i)}" cy="${y(p.income)}" r="4.5"/>`,
      `<text x="${x(i)}" y="${height - 9}" text-anchor="middle" class="${i === last ? 'chart__label--active' : ''}">${monthShort(p.month)}</text>`,
    );
  });

  // Net annotation for the selected month.
  const selected = points[last];
  if (selected.income || selected.spending) {
    parts.push(
      `<text class="chart__annotation" x="${x(last) + bandWidth / 2 - 4}" y="${margin.top - 6}" text-anchor="end">Net ${formatSigned(selected.income - selected.spending)}</text>`,
    );
  }

  svg.innerHTML = parts.join('');
}
