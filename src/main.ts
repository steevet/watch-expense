import './styles/index.css';

import { mountToast } from './components/toast';
import { initRouter } from './router';
import { store } from './state/store';
import { budgetsView } from './views/budgets';
import { footerView } from './views/footer';
import { goalsView } from './views/goals';
import { headerView } from './views/header';
import { historyView } from './views/history';
import { incomeView } from './views/income';
import { overviewView, redrawTrendChart } from './views/overview';
import { transactionsView } from './views/transactions';
import type { View } from './views/view';

const views: View[] = [
  headerView,
  overviewView,
  transactionsView,
  budgetsView,
  incomeView,
  goalsView,
  historyView,
  footerView,
];

const renderAll = (): void => {
  const state = store.current;
  const month = store.selectedMonth;
  for (const view of views) view.render(state, month);
};

views.forEach((view) => view.mount());
mountToast();

store.subscribe(renderAll);
renderAll();

// The chart can't measure itself while hidden, so redraw when the overview is shown.
initRouter((view) => {
  if (view === 'overview') requestAnimationFrame(redrawTrendChart);
});
