import { drawTrendChart, type TrendPoint } from '../charts/trendChart';
import { budgetRow, emptyState, goalCard, kpi } from '../components/templates';
import { OVERVIEW_BUDGET_ROWS, TREND_MONTHS } from '../constants';
import { createSampleState } from '../data/sample';
import { budgetStatus, healthLabel, healthScore, summarizeMonth } from '../lib/finance';
import { store } from '../state/store';
import type { AppState } from '../types';
import { addMonths, currentMonth, monthLong, monthName, monthShort } from '../utils/date';
import { qs } from '../utils/dom';
import { escapeHtml, formatMoney, formatPercent, formatSigned } from '../utils/format';
import type { View } from './view';

let trendPoints: TrendPoint[] = [];

export function redrawTrendChart(): void {
  drawTrendChart(qs<SVGSVGElement>('#trend-svg'), trendPoints);
}

const chartObserver = new ResizeObserver(() => redrawTrendChart());

/** Drops sample transactions and goals but keeps the budget limits as a starting point. */
function freshState(state: Readonly<AppState>): AppState {
  return {
    version: 1,
    isSample: false,
    transactions: [],
    budgets: { ...state.budgets },
    goals: [],
  };
}

export const overviewView: View = {
  mount() {
    chartObserver.observe(qs('#trend-chart'));

    qs('#clear-sample').addEventListener('click', () => {
      store.commit((state) => freshState(state), {
        message: 'Cleared the sample entries and goals; budget limits kept',
      });
      store.setMonth(currentMonth());
    });

    qs('#restore-sample').addEventListener('click', () => {
      store.commit(() => createSampleState(), { message: 'Sample data restored' });
    });
  },

  render(state, month) {
    const prevMonth = addMonths(month, -1);
    const now = summarizeMonth(state.transactions, month);
    const prev = summarizeMonth(state.transactions, prevMonth);
    const health = healthScore(state, month);
    const prevHealth = healthScore(state, prevMonth);
    const name = monthName(month);

    // Headline and summary
    qs('#overview-title').textContent = !now.count
      ? `Nothing logged for ${monthLong(month)} yet`
      : now.net >= 0
        ? `You kept ${formatMoney(now.net)} of ${name}'s income, ${formatPercent(now.savingsRate)}`
        : `${name} spending ran ${formatMoney(-now.net)} over income`;

    const overBudget = Object.entries(state.budgets).filter(
      ([cat, limit]) => limit > 0 && (now.byCategory[cat] ?? 0) > limit,
    );
    qs('#overview-summary').textContent = !now.count
      ? 'Add a transaction to see your month take shape.'
      : overBudget.length
        ? `${overBudget
            .map(
              ([cat, limit]) =>
                `${cat} went ${formatMoney((now.byCategory[cat] ?? 0) - limit)} over its limit`,
            )
            .join('; ')}. Everything else stayed within budget.`
        : 'Every category stayed within its budget.';

    // KPI row
    const hasPrev = prev.count > 0;
    const change = (delta: number, increaseIsBad: boolean): string => {
      if (!hasPrev) return `No data for ${monthShort(prevMonth)}`;
      const tone = delta === 0 ? '' : delta > 0 === increaseIsBad ? 'is-bad' : 'is-good';
      return `<span class="${tone}">${formatSigned(delta)}</span> vs ${monthShort(prevMonth)}`;
    };
    const healthDelta = health.score - prevHealth.score;
    const healthChange = hasPrev
      ? ` · ${healthDelta >= 0 ? '+' : '−'}${Math.abs(healthDelta)} pts vs ${monthShort(prevMonth)}`
      : '';

    qs('#overview-kpis').innerHTML = [
      kpi('Income', formatMoney(now.income), change(now.income - prev.income, false)),
      kpi('Spent', formatMoney(now.spending), change(now.spending - prev.spending, true)),
      kpi(
        'Net saved',
        formatMoney(now.net),
        now.income ? `${formatPercent(now.savingsRate)} savings rate` : 'No income yet',
      ),
      kpi(
        'Health score',
        `${health.score}<small>/100</small>`,
        `${healthLabel(health.score)}${healthChange}`,
      ),
    ].join('');

    // Budgets: the categories closest to (or over) their limit
    const budgetRows = Object.entries(state.budgets)
      .filter(([, limit]) => limit > 0)
      .map(([cat, limit]) => ({ cat, status: budgetStatus(now.byCategory[cat] ?? 0, limit) }))
      .sort((a, b) => b.status.spent / b.status.limit - a.status.spent / a.status.limit)
      .slice(0, OVERVIEW_BUDGET_ROWS);
    qs('#overview-budgets').innerHTML = budgetRows.length
      ? budgetRows.map(({ cat, status }) => budgetRow(cat, status)).join('')
      : emptyState('No budget limits yet. Set them under Budgets.');

    // Health breakdown
    qs('#overview-health').innerHTML = health.components
      .map(
        (c) => `<div class="health-row">
          <span class="health-row__name">${c.label}</span>
          <div class="track"><i class="track__fill" style="width:${(c.points / c.max) * 100}%"></i></div>
          <span class="num">${Math.round(c.points)}/${c.max}</span>
          <small>${escapeHtml(c.detail)}</small>
        </div>`,
      )
      .join('');

    // Goals
    qs('#overview-goals').innerHTML = state.goals.length
      ? state.goals.map((goal) => goalCard(goal, false)).join('')
      : emptyState('No goals yet.');

    qs('#sample-note').hidden = !state.isSample;

    // Trend chart: the selected month and the five before it
    trendPoints = Array.from({ length: TREND_MONTHS }, (_, i) => {
      const m = addMonths(month, i - (TREND_MONTHS - 1));
      const s = summarizeMonth(state.transactions, m);
      return { month: m, income: s.income, spending: s.spending };
    });
    redrawTrendChart();
  },
};
