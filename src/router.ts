import { VIEWS, type ViewName } from './constants';
import { qs, qsa } from './utils/dom';

const isView = (value: string): value is ViewName => (VIEWS as readonly string[]).includes(value);

/** Hash routing: #overview, #transactions, … Unknown hashes fall back to the overview. */
export function initRouter(onShow?: (view: ViewName) => void): void {
  const apply = () => {
    const hash = location.hash.slice(1);
    const active: ViewName = isView(hash) ? hash : 'overview';

    for (const view of VIEWS) qs(`#view-${view}`).hidden = view !== active;

    for (const link of qsa<HTMLAnchorElement>('#tabs a')) {
      if (link.getAttribute('href') === `#${active}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    onShow?.(active);
  };

  window.addEventListener('hashchange', apply);
  apply();
}
