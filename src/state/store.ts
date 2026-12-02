import { createEmptyState } from '../data/emptyState';
import { defaultMonth } from '../lib/finance';
import { localStorageAdapter, type StorageAdapter } from '../services/storage';
import type { AppState } from '../types';

export interface Notice {
  message: string;
  canUndo: boolean;
}

interface CommitOptions {
  /** Shown in the toast after the change. */
  message?: string;
  /** Keep a snapshot so the change can be undone. Defaults to true. */
  undoable?: boolean;
}

type Listener = () => void;
type NoticeListener = (notice: Notice) => void;

/**
 * Single source of truth for app data plus the selected month.
 * Every change goes through commit(), which persists, re-renders and
 * keeps one level of undo.
 */
export class Store {
  private state: AppState;
  private month: string;
  private undoSnapshot: string | null = null;
  private readonly listeners = new Set<Listener>();
  private readonly noticeListeners = new Set<NoticeListener>();

  constructor(
    initial: AppState,
    private readonly storage: StorageAdapter,
  ) {
    this.state = initial;
    this.month = defaultMonth(initial.transactions);
  }

  get current(): Readonly<AppState> {
    return this.state;
  }

  get selectedMonth(): string {
    return this.month;
  }

  setMonth(month: string): void {
    if (month === this.month) return;
    this.month = month;
    this.emit();
  }

  /** Mutate the state in place, or return a new state to replace it. */
  commit(mutate: (draft: AppState) => AppState | void, options: CommitOptions = {}): void {
    const { message, undoable = true } = options;
    const snapshot = JSON.stringify(this.state);
    const next = mutate(this.state);
    if (next) this.state = next;
    this.undoSnapshot = undoable ? snapshot : null;
    this.storage.save(this.state);
    this.emit();
    if (message) this.notify({ message, canUndo: undoable });
  }

  undo(): void {
    if (!this.undoSnapshot) return;
    this.state = JSON.parse(this.undoSnapshot) as AppState;
    this.undoSnapshot = null;
    this.storage.save(this.state);
    this.emit();
    this.notify({ message: 'Undone', canUndo: false });
  }

  /** Show a message without changing state. */
  notify(notice: Notice): void {
    this.noticeListeners.forEach((listener) => listener(notice));
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onNotice(listener: NoticeListener): () => void {
    this.noticeListeners.add(listener);
    return () => this.noticeListeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export const store = new Store(
  localStorageAdapter.load() ?? createEmptyState(),
  localStorageAdapter,
);
