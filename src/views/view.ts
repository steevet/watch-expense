import type { AppState } from '../types';

/**
 * Each screen binds its DOM events once in mount(), then redraws from
 * state in render(), which runs after every store change.
 */
export interface View {
  mount(): void;
  render(state: Readonly<AppState>, month: string): void;
}
