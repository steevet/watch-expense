import { logIn, register, type User } from '../services/auth';
import { qs } from '../utils/dom';

type Mode = 'login' | 'register';

const MIN_PASSWORD_LENGTH = 8;

let mode: Mode = 'login';

const emailInput = () => qs<HTMLInputElement>('#auth-email');
const passwordInput = () => qs<HTMLInputElement>('#auth-password');
const errorText = () => qs('#auth-error');
const submitButton = () => qs<HTMLButtonElement>('#auth-submit');

/** Switch the form between "Log in" and "Create an account". */
function setMode(next: Mode): void {
  mode = next;
  const isLogin = mode === 'login';
  qs('#auth-title').textContent = isLogin ? 'Log in' : 'Create your account';
  submitButton().textContent = isLogin ? 'Log in' : 'Create account';
  qs('#auth-switch-text').textContent = isLogin ? 'New to Watch Expense?' : 'Already have an account?';
  qs('#auth-switch').textContent = isLogin ? 'Create an account' : 'Log in instead';
  qs('#auth-hint').hidden = isLogin;
  // Tells password managers whether to fill a saved password or suggest a new one.
  passwordInput().autocomplete = isLogin ? 'current-password' : 'new-password';
  errorText().textContent = '';
}

/** Checks we can do before asking the server. The server checks again. */
function validate(email: string, password: string): string | null {
  if (!email) return 'Enter your email address.';
  if (!emailInput().checkValidity()) return 'Enter a valid email address.';
  if (!password) return 'Enter your password.';
  if (mode === 'register' && password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

/** Wires up the login form. `onSignedIn` runs after a successful login or sign-up. */
export function mountAuthScreen(onSignedIn: (user: User) => Promise<void>): void {
  qs('#auth-switch').addEventListener('click', () =>
    setMode(mode === 'login' ? 'register' : 'login'),
  );

  qs<HTMLFormElement>('#auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = emailInput().value.trim();
    const password = passwordInput().value;

    const problem = validate(email, password);
    if (problem) {
      errorText().textContent = problem;
      return;
    }

    const button = submitButton();
    const label = button.textContent;
    button.disabled = true;
    button.textContent = mode === 'login' ? 'Logging in…' : 'Creating account…';
    errorText().textContent = '';

    try {
      const user = mode === 'login' ? await logIn(email, password) : await register(email, password);
      passwordInput().value = '';
      await onSignedIn(user);
    } catch (error) {
      errorText().textContent = error instanceof Error ? error.message : 'Something went wrong.';
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}

export function showAuthScreen(message = ''): void {
  qs('#boot').hidden = true;
  qs('#app').hidden = true;
  qs('#auth-screen').hidden = false;
  errorText().textContent = message;
  emailInput().focus();
}