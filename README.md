# Watch Expense

A budgeting app with a financial-health dashboard, category budgets, income tracking, savings goals and month-over-month history.

## Run it

Open `index.html` in any modern browser. There's no build step and nothing to install.

## Data storage

- **Published on Claude:** entries are saved privately to the signed-in user's account.
- **Opened locally:** entries are saved in your browser's localStorage, so they stay on that browser only.

The app first loads with sample data for a student budget covering June to November 2026. Use "Clear it and start fresh" on the Overview to remove it.

## Features

- **Overview:** the month's summary, income, spending, net saved, a 0–100 health score, a six-month chart, budget progress and goals
- **Transactions:** add, edit, delete with undo, search, filter by month, copy as CSV
- **Budgets:** monthly limits per category with spent and remaining amounts
- **Income:** funding by source and a six-month average
- **Savings goals:** progress, monthly amount needed to reach each target, contributions and withdrawals
- **History:** a month-by-month table and a category comparison against the previous month

## Health score

| Part | Points | How it's scored |
|---|---|---|
| Savings rate | 50 | Full marks at a savings rate of 20% or more |
| Budgets kept | 35 | Share of categories that stayed within their limit |
| Goal progress | 15 | Average funding across all goals |
