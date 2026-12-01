import { TOAST_DURATION_MS } from '../constants';
import { store } from '../state/store';
import { qs } from '../utils/dom';

let hideTimer: ReturnType<typeof setTimeout> | undefined;

export function mountToast(): void {
  const toast = qs('#toast');
  const message = qs('#toast-message');
  const undo = qs<HTMLButtonElement>('#toast-undo');

  undo.addEventListener('click', () => store.undo());

  store.onNotice(({ message: text, canUndo }) => {
    message.textContent = text;
    undo.hidden = !canUndo;
    toast.hidden = false;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      toast.hidden = true;
    }, TOAST_DURATION_MS);
  });
}
