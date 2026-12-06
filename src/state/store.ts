// import { createEmptyState } from '../data/emptyState';
// import { defaultMonth } from '../lib/finance';
// import { localStorageAdapter, type StorageAdapter } from '../services/storage';
// import type { AppState } from '../types';

// export interface Notice {
//   message: string;
//   canUndo: boolean;
// }

// interface CommitOptions {
//   /** Shown in the toast after the change. */
//   message?: string;
//   /** Keep a snapshot so the change can be undone. Defaults to true. */
//   undoable?: boolean;
// }

// type Listener = () => void;
// type NoticeListener = (notice: Notice) => void;

// /**
//  * Single source of truth for app data plus the selected month.
//  * Every change goes through commit(), which persists, re-renders and
//  * keeps one level of undo.
//  */
// export class Store {
//   private state: AppState;
//   private month: string;
//   private undoSnapshot: string | null = null;
//   private readonly listeners = new Set<Listener>();
//   private readonly noticeListeners = new Set<NoticeListener>();

//   constructor(
//     initial: AppState,
//     private readonly storage: StorageAdapter,
//   ) {
//     this.state = initial;
//     this.month = defaultMonth(initial.transactions);
//   }

//   get current(): Readonly<AppState> {
//     return this.state;
//   }

//   get selectedMonth(): string {
//     return this.month;
//   }

//   setMonth(month: string): void {
//     if (month === this.month) return;
//     this.month = month;
//     this.emit();
//   }

//   /** Mutate the state in place, or return a new state to replace it. */
//   commit(mutate: (draft: AppState) => AppState | void, options: CommitOptions = {}): void {
//     const { message, undoable = true } = options;
//     const snapshot = JSON.stringify(this.state);
//     const next = mutate(this.state);
//     if (next) this.state = next;
//     this.undoSnapshot = undoable ? snapshot : null;
//     this.storage.save(this.state);
//     this.emit();
//     if (message) this.notify({ message, canUndo: undoable });
//   }

//   undo(): void {
//     if (!this.undoSnapshot) return;
//     this.state = JSON.parse(this.undoSnapshot) as AppState;
//     this.undoSnapshot = null;
//     this.storage.save(this.state);
//     this.emit();
//     this.notify({ message: 'Undone', canUndo: false });
//   }

//   /** Show a message without changing state. */
//   notify(notice: Notice): void {
//     this.noticeListeners.forEach((listener) => listener(notice));
//   }

//   subscribe(listener: Listener): () => void {
//     this.listeners.add(listener);
//     return () => this.listeners.delete(listener);
//   }

//   onNotice(listener: NoticeListener): () => void {
//     this.noticeListeners.add(listener);
//     return () => this.noticeListeners.delete(listener);
//   }

//   private emit(): void {
//     this.listeners.forEach((listener) => listener());
//   }
// }

// export const store = new Store(
//   localStorageAdapter.load() ?? createEmptyState(),
//   localStorageAdapter,
// );

import { SAVE_DELAY_MS } from '../constants';
import { createEmptyState } from '../data/emptyState';
import { defaultMonth } from '../lib/finance';
import { apiStorage, type StorageAdapter } from '../services/storage';
import type { AppState } from '../types';

export interface Notice {
  message: string;
  canUndo: boolean;
}

export type SaveStatus = 'saved' | 'saving' | 'error';

interface CommitOptions {
  /** Shown in the toast after the change. */
  message?: string;
  /** Keep a snapshot so the change can be undone. Defaults to true. */
  undoable?: boolean;
}

type Listener = () => void;
type NoticeListener = (notice: Notice) => void;
type StatusListener = (status: SaveStatus) => void;

/**
 * Single source of truth for app data plus the selected month.
 * Every change goes through commit(), which updates the screen at once,
 * keeps one level of undo, and saves to the server shortly after.
 */
export class Store {
  private state: AppState = createEmptyState();
  private month: string = defaultMonth([]);
  private undoSnapshot: string | null = null;
  private readonly listeners = new Set<Listener>();
  private readonly noticeListeners = new Set<NoticeListener>();
  private readonly statusListeners = new Set<StatusListener>();

  // Saving
  private status: SaveStatus = 'saved';
  private hasPendingChanges = false;
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private saveQueue: Promise<void> = Promise.resolve();

  constructor(private readonly storage: StorageAdapter) {}

  get current(): Readonly<AppState> {
    return this.state;
  }

  get selectedMonth(): string {
    return this.month;
  }

  get saveStatus(): SaveStatus {
    return this.status;
  }

  /** Put freshly loaded data in place (after login). Doesn't save or create an undo step. */
  load(state: AppState): void {
    this.state = state;
    this.month = defaultMonth(state.transactions);
    this.undoSnapshot = null;
    this.emit();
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
    this.scheduleSave();
    this.emit();
    if (message) this.notify({ message, canUndo: undoable });
  }

  undo(): void {
    if (!this.undoSnapshot) return;
    this.state = JSON.parse(this.undoSnapshot) as AppState;
    this.undoSnapshot = null;
    this.scheduleSave();
    this.emit();
    this.notify({ message: 'Undone', canUndo: false });
  }

  /**
   * Send any unsaved changes now (used before logging out).
   * Saves run one after another, so the server always ends up with the newest state.
   */
  saveNow(): Promise<void> {
    clearTimeout(this.saveTimer);
    if (!this.hasPendingChanges) return this.saveQueue;
    this.hasPendingChanges = false;

    this.saveQueue = this.saveQueue.then(async () => {
      try {
        await this.storage.save(this.state);
        if (!this.hasPendingChanges) this.setStatus('saved');
      } catch (error) {
        this.hasPendingChanges = true; // try again with the next change
        this.setStatus('error');
        this.notify({
          message: error instanceof Error ? error.message : 'Could not save your changes',
          canUndo: false,
        });
      }
    });
    return this.saveQueue;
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

  onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  /** Wait a moment so quick changes (typing, several clicks) go out as one request. */
  private scheduleSave(): void {
    this.hasPendingChanges = true;
    this.setStatus('saving');
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.saveNow(), SAVE_DELAY_MS);
  }

  private setStatus(status: SaveStatus): void {
    this.status = status;
    this.statusListeners.forEach((listener) => listener(status));
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export const store = new Store(apiStorage);