# Watch Expense

A personal budgeting dashboard for tracking spending against category budgets, logging income, saving toward goals and comparing months.

Built with **TypeScript** and **Vite**, with no UI framework. The app uses typed modules, a small central store, and pure finance logic covered by unit tests.

## Features

- **Overview:** the month's summary, income, spending, net saved and a 0–100 financial health score, with a six-month income vs. spending chart
- **Transactions:** add, edit and delete with one-step undo, plus search, month filter and CSV export
- **Budgets:** a monthly limit per category, with live spent / remaining bars
- **Income:** funding by source and a rolling average
- **Savings goals:** progress, the monthly amount needed to reach each target date, and contributions and withdrawals
- **History:** a month-by-month table and a category comparison against the previous month
- Light and dark themes that follow the OS, plus responsive layouts down to 360px

## Getting started

Requires Node 22.12 or newer (Node 24 LTS recommended). With nvm, run `nvm use` to pick up `.nvmrc`.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script              | What it does                      |
| ------------------- | --------------------------------- |
| `npm run dev`       | Start the Vite dev server         |
| `npm run build`     | Type-check, then build to `dist/` |
| `npm run preview`   | Serve the production build        |
| `npm test`          | Run unit tests (Vitest)           |
| `npm run lint`      | ESLint with typescript-eslint     |
| `npm run format`    | Format with Prettier              |
| `npm run typecheck` | `tsc --noEmit`                    |

## Project structure

```
src/
├── main.ts               # Entry: mounts views, wires store → render, starts router
├── router.ts             # Hash routing (#overview, #transactions, …)
├── constants.ts          # Categories, sources, weights, limits
├── types.ts              # Domain types (Transaction, SavingsGoal, AppState, …)
├── state/store.ts        # Central store: commit / undo / subscribe / notices
├── services/storage.ts   # StorageAdapter interface + localStorage implementation
├── lib/finance.ts        # Pure logic: month summaries, budgets, goals, health score
├── data/emptyState.ts    # The empty state a new user starts with
├── charts/trendChart.ts  # SVG income vs. spending chart
├── components/           # Toast + shared HTML templates
├── views/                # One module per screen (mount + render)
├── utils/                # Dates, formatting, DOM helpers, CSV, math
└── styles/               # tokens → base → layout → components
tests/                    # Vitest unit tests for finance + utils
```

### How it fits together

- **Store:** every change goes through `store.commit(mutator, { message })`. The store saves through the storage adapter, notifies subscribers and keeps a snapshot for undo.
- **Views:** each one implements `mount()` (binds events once) and `render(state, month)` (redraws from state after every commit).
- **Persistence:** goes through `StorageAdapter`. Data currently lives in `localStorage`; connecting a REST backend only requires a new adapter.
- **Security:** user-entered text is escaped before it goes into HTML templates.

## Health score

| Component     | Points | Scoring                                        |
| ------------- | -----: | ---------------------------------------------- |
| Savings rate  |     50 | Full marks at a 20% savings rate or better     |
| Budgets kept  |     35 | Share of limited categories within their limit |
| Goal progress |     15 | Average funding across all goals               |

## Data

The app starts empty: no transactions, budget limits or goals. Every amount is entered by the user. **Clear all data** in the footer resets everything (and can be undone from the toast).
