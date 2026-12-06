import './styles/index.css';

import { mountToast } from './components/toast';
import { initRouter } from './router';
import { getCurrentUser, type User } from './services/auth';
import { apiStorage } from './services/storage';
import { store } from './state/store';
import { qs } from './utils/dom';
import { mountAuthScreen, showAuthScreen } from './views/auth';
import { budgetsView } from './views/budgets';
import { footerView } from './views/footer';
import { goalsView } from './views/goals';
import { headerView, setSignedInUser } from './views/header';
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

/** Load the user's data from the server, then show the app. */
async function enterApp(user: User): Promise<void> {
  setSignedInUser(user.email);
  store.load(await apiStorage.load()); // triggers renderAll through subscribe

  qs('#boot').hidden = true;
  qs('#auth-screen').hidden = true;
  qs('#app').hidden = false;

  // The chart can't measure itself while hidden, so redraw when the overview is shown.
  initRouter((view) => {
    if (view === 'overview') requestAnimationFrame(redrawTrendChart);
  });
}

async function start(): Promise<void> {
  views.forEach((view) => view.mount());
  mountToast();
  mountAuthScreen(enterApp);
  store.subscribe(renderAll);
  renderAll();

  // Warn before closing the tab if the last changes haven't reached the server.
  window.addEventListener('beforeunload', (event) => {
    if (store.saveStatus !== 'saved') event.preventDefault();
  });

  try {
    const user = await getCurrentUser();
    if (user) await enterApp(user);
    else showAuthScreen();
  } catch (error) {
    showAuthScreen(error instanceof Error ? error.message : 'Something went wrong.');
  }
}

void start();