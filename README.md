# Watch Expense

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-729B1B?logo=vitest&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=nodedotjs&logoColor=white)

A responsive personal finance dashboard for tracking expenses, monitoring category budgets, logging income and planning savings goals. Watch Expense turns manually entered financial records into monthly summaries, visual spending trends and actionable budgeting insights.

Built with vanilla TypeScript and Vite, without a UI framework or backend, the application demonstrates modular frontend architecture, centralized state management, browser persistence, financial data aggregation and unit-tested business logic.

<img width="1371" height="772" alt="Screenshot 2026-12-02 at 10 32 07 AM" src="https://github.com/user-attachments/assets/b889ea79-fa10-4338-8f17-5d8e0e3839b1" />


## Features

| Module | Functionality |
| --- | --- |
| Overview | Monthly income, spending, net savings, financial health score and six-month trend chart |
| Transactions | Create, edit and delete income or expense records; search by category or note; filter by month or all time; copy all records as CSV |
| Budgets | Configure recurring monthly category limits, visualize spending and identify overspending |
| Income | Review income sources, funding breakdown and average income across recent months with income |
| Savings goals | Set target amounts and dates, record contributions and withdrawals, calculate required monthly savings and track goal status |
| History | Review up to 12 months with recorded transactions and compare category spending against the preceding calendar month |

Additional features include one-step undo for data changes, toast notifications, responsive layouts, OS-driven light and dark themes, Canadian dollar formatting and persistent local data.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| TypeScript | Typed domain models, business logic and DOM interactions |
| HTML5 and CSS3 | Semantic interface, responsive layouts and design tokens |
| Vite | Development server and production bundling |
| Web Storage API | Local persistence using `localStorage` |
| SVG | Custom income and spending visualization without a charting dependency |
| Vitest | Unit testing for finance calculations and utilities |
| ESLint / typescript-eslint | Static code analysis |
| Prettier | Consistent source formatting |

## System Architecture

The application separates presentation, state management, financial calculations and persistence. Views bind events once and render from the current state and selected month. The centralized store coordinates mutations, persistence and subscriber notifications.

```mermaid
flowchart TD
    U[User] --> V[Views and DOM event handlers]
    R[Hash router] --> V
    V -->|commit or select month| S[Central Store]
    S -->|notify subscribers| M[Render coordinator]
    M -->|state and selected month| V
    V --> F[Pure finance functions]
    F --> V
    V --> C[SVG trend chart]
    S -->|load and save| A[StorageAdapter]
    A --> L[(Browser localStorage)]
    S -->|notice and undo| T[Toast component]
    T -->|undo| S
```

### Architectural decisions

- **Centralized state:** `Store` provides a single source of truth for transactions, budgets, goals and the selected month.
- **Observer-style updates:** subscribed render callbacks run after state changes, keeping screens synchronized.
- **Snapshot-based undo:** the store retains one serialized state snapshot for reversing an undoable mutation.
- **Persistence abstraction:** the `StorageAdapter` interface separates storage from application logic. A remote asynchronous backend would require an adapted persistence contract and integration work.
- **Pure business logic:** finance calculations are separated from DOM rendering, allowing deterministic unit tests with explicit inputs.
- **Hash-based routing:** browser navigation switches among six views without requiring a routing library.

## Data Model

```mermaid
classDiagram
    class AppState {
        +version: 1
        +transactions: Transaction[]
        +budgets: Budgets
        +goals: SavingsGoal[]
    }
    class Transaction {
        +id: string
        +date: string
        +kind: expense or income
        +category: string
        +amount: number
        +note: string
    }
    class SavingsGoal {
        +id: string
        +name: string
        +target: number
        +saved: number
        +due: string
    }
    class Budgets {
        category to monthly limit
    }
    AppState *-- Transaction
    AppState *-- SavingsGoal
    AppState *-- Budgets
```

Dates use ISO strings (`YYYY-MM-DD`), while monthly reporting uses `YYYY-MM`. Budgets map expense categories to monthly spending limits. The persisted state is versioned and stored under `watch-expense:v1`.

## Financial Calculations

The domain logic in `src/lib/finance.ts` computes monthly totals, budget utilization, savings goal progress and financial health.

- Net savings = income − spending.
- Savings rate = net savings / income (zero when no income is logged).
- Budget remaining = limit − spending; a zero limit means no configured spending cap.
- Goal progress = saved amount / target, clamped between 0% and 100%.
- Monthly goal contribution = remaining target amount / months remaining, with a minimum denominator of one month.

### Financial Health Score

The dashboard calculates an application-defined score from 0 to 100:

| Component | Maximum points | Calculation |
| --- | ---: | --- |
| Savings rate | 50 | Proportional to the savings rate, capped at a 20% savings rate |
| Budgets kept | 35 | Proportion of configured category limits not exceeded |
| Goal progress | 15 | Average funding progress across all savings goals |
| **Total** | **100** | Rounded sum of the three components |

Missing income, configured budgets or goals contributes zero points for the respective component. The score uses four labels: Strong (80–100), Steady (60–79), Stretched (40–59) and At risk (0–39). It is a budgeting heuristic, not a credit score or professional financial assessment.

## Project Structure

```text
watch-expense/
├── public/                 # Static assets
├── src/
│   ├── charts/             # Custom SVG trend chart
│   ├── components/         # Shared templates and toast notifications
│   ├── data/               # Empty initial state
│   ├── lib/finance.ts      # Financial calculations
│   ├── services/storage.ts # Persistence interface and implementation
│   ├── state/store.ts      # Central store and undo logic
│   ├── styles/             # Tokens, base, layout and component styles
│   ├── utils/              # Date, formatting, CSV, DOM, ID and math helpers
│   ├── views/              # Individual dashboard screens
│   ├── constants.ts        # Categories, routes and scoring weights
│   ├── main.ts             # Application bootstrap and render coordination
│   ├── router.ts           # Hash-based navigation
│   └── types.ts            # Typed domain models
├── tests/
│   ├── finance.test.ts     # Finance logic tests
│   └── utils.test.ts       # Utility tests
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── eslint.config.js
└── .nvmrc
```

## Getting Started

### Prerequisites

- Git
- Node.js 22.12 or newer, as declared in `package.json` (the repository's `.nvmrc` selects Node 24)
- npm

### Installation

```bash
git clone https://github.com/steevet/watch-expense.git
cd watch-expense
```

If using nvm, install and select the repository's Node version:

```bash
nvm install
nvm use
```

Install dependencies and start the application:

```bash
npm ci
npm run dev
```

Open `http://localhost:5173` (or the URL displayed by Vite). No API keys, database server or environment variables are required.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and generate the production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm test` | Run Vitest unit tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files with Prettier |
| `npm run format:check` | Check formatting |

## Usage

1. Open Transactions and record income and expenses with a date, category, amount and optional note.
2. Set monthly category limits in Budgets.
3. Create savings goals with a target amount and date, then record contributions as needed.
4. Select a reporting month and review the Overview, Income and History screens.
5. Copy transaction records as CSV for external analysis or reporting.

The application starts with no sample financial records. The footer offers a clear-all-data action with a one-step undo notification.

## Testing

The repository includes Vitest suites covering monthly aggregation, category and source grouping, default month selection, budget thresholds, funded and overdue goals, health scoring, empty-state creation, date arithmetic, money formatting, HTML escaping, chart scaling and CSV serialization.

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Data Privacy and Limitations

Financial records are stored in the current browser and origin. The application does not currently provide authentication, server-side storage, encryption of stored records, bank integrations or cross-device synchronization. Clearing browser storage can remove saved records. CSV export copies transactions only, not a complete backup of budgets and goals.

User-entered text is escaped in HTML templates, and the storage adapter handles parsing and storage errors. These measures do not constitute a full security audit.

## Future Improvements

- Add a backend API, authentication and persistent database for cross-device synchronization.
- Support CSV import and complete data backup and restore.
- Store money as integer cents to reduce floating-point rounding issues.
- Strengthen persisted-data validation and surface storage failures in the UI.
- Protect spreadsheet exports against formula injection.
- Add store, storage adapter and browser end-to-end tests.
- Automate checks with GitHub Actions and publish a live demo.
- Add application screenshots using synthetic financial data.

## Author

[Steeve Toussaint](https://github.com/steevet)
