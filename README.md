# Watch Expense — Personal Finance Dashboard

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white) ![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)

## Overview

Watch Expense is a full-stack personal finance application designed to help users track income and expenses, manage category budgets, monitor savings goals and understand their financial habits over time.

The application combines a framework-free TypeScript frontend with an Express REST API and MongoDB persistence. Users register with an email and password and access their own financial ledger through signed cookie-based sessions. The project demonstrates modular application design, REST API development, database modeling, authentication, validation and automated unit testing.

## Features

- **Financial dashboard:** Monthly income, spending, net savings, a financial health score and a six-month income-versus-spending chart.
- **Transaction management:** Add, edit, delete, search and filter transactions; export records to CSV and undo the latest change.
- **Budget management:** Set spending limits by category and monitor spending, remaining balances and overspending.
- **Income tracking:** View income by source and rolling averages.
- **Savings goals:** Set target amounts and dates, track contributions and withdrawals, and calculate required monthly savings.
- **Financial history:** Compare monthly results and category spending against the previous month.
- **User accounts:** Register, log in, log out and restore an existing session on page load.
- **Automatic persistence:** Save changes to a user-specific MongoDB ledger, with save status and error feedback.
- **Responsive interface:** Light and dark themes that follow system preferences, with layouts designed for screens down to 360px.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | TypeScript, HTML5, CSS3, Vite, native DOM APIs |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB, Mongoose (MongoDB Atlas compatible) |
| Authentication | JSON Web Tokens (JWT), bcryptjs, cookie-parser |
| Validation and protection | Zod, express-rate-limit |
| Visualization | Custom SVG charts |
| Testing | Vitest |
| Developer tooling | npm, ESLint, Prettier, tsx |

## System Architecture

```mermaid
flowchart TD
    U[User] --> V[Frontend views and event handlers]
    R[Hash router] --> V
    V --> S[Central state store]
    S --> V
    V --> F[Financial calculation module]
    V --> C[SVG charts]
    S --> A[Storage adapter]
    A --> H[HTTP API client]
    V --> AU[Authentication service]
    AU --> H
    H -->|JSON and session cookie| E[Express REST API]
    E --> AR[Authentication routes]
    E --> M[Authentication middleware]
    M --> DR[Protected ledger routes]
    AR --> Z[Zod validation]
    DR --> Z
    AR --> UM[User model]
    AR --> LM[Ledger model]
    DR --> LM
    UM --> DB[(MongoDB)]
    LM --> DB
```

During local development, Vite forwards `/api` requests to Express on port 3000. The browser uses same-origin requests, allowing session cookies to accompany API calls automatically.

### Architectural Decisions

| Decision | Rationale |
| --- | --- |
| Modular frontend views | Separates event binding and rendering from state and calculations. |
| Centralized store | Provides one source of truth, subscriber notifications and one-step undo. |
| Storage adapter interface | Decouples persistence from the frontend views and state logic. |
| Pure finance functions | Makes financial calculations easier to test independently. |
| Debounced saves | Groups rapid edits into a single request after a 600 ms delay. |
| Serialized save queue | Prevents overlapping saves from the same client from completing out of order. |
| Express app factory | Separates HTTP application setup from database connection and server startup, supporting future integration tests. |
| Embedded ledger document | Simplifies loading and saving an entire user's financial state in one database operation. |

## Authentication and Security

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Express API
    participant D as MongoDB
    B->>A: POST /api/auth/login
    A->>A: Validate credentials with Zod
    A->>D: Find user by email
    D-->>A: User and password hash
    A->>A: Compare password with bcrypt
    A-->>B: User response and signed HTTP-only cookie
    B->>A: GET /api/data with cookie
    A->>A: Verify JWT and attach req.userId
    A->>D: Find ledger by authenticated user ID
    D-->>A: Financial ledger
    A-->>B: JSON financial state
```

- Passwords are hashed using bcrypt with 12 salt rounds; plaintext passwords are not stored.
- HS256 JWT sessions expire after seven days and are stored in the `we_session` HTTP-only cookie.
- Cookies use `SameSite=Lax` and the `Secure` flag in production.
- The `requireAuth` middleware verifies the token and attaches the authenticated user ID to the request. Ledger queries use this ID rather than trusting a user ID supplied by the browser.
- Registration and login share a rate limiter of 20 attempts per IP address per 15 minutes.
- Zod validates request bodies, including transaction amounts, date formats and collection limits.
- Express limits JSON request bodies to 2 MB and uses centralized error handling.
- User-entered text is escaped before insertion into HTML templates.
- Database credentials and JWT signing secrets are supplied through environment variables.

These controls provide a foundation for application security, not a guarantee of production readiness. Logout clears the browser cookie; it does not revoke an already-issued JWT on the server.

## REST API

All endpoints are relative to the same origin as the frontend in local development.

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | No | Check API availability. |
| POST | `/api/auth/register` | No | Create an account and empty ledger, then start a session. |
| POST | `/api/auth/login` | No | Validate credentials and start a session. |
| POST | `/api/auth/logout` | No | Clear the session cookie. |
| GET | `/api/auth/me` | Yes | Retrieve the currently authenticated user. |
| GET | `/api/data` | Yes | Load the authenticated user's financial state. |
| PUT | `/api/data` | Yes | Validate and replace the user's financial state. |

### Example requests

Register a user:

```json
{
  "email": "demo@example.com",
  "password": "example-password"
}
```

Send this body to `POST /api/auth/register` or, for an existing account, `POST /api/auth/login`. Both set a session cookie on success.

Save a ledger using `PUT /api/data` with a valid session cookie:

```json
{
  "version": 1,
  "transactions": [
    {
      "id": "txn-001",
      "date": "2026-12-01",
      "kind": "expense",
      "category": "Groceries",
      "amount": 75.50,
      "note": "Weekly groceries"
    }
  ],
  "budgets": { "Groceries": 400 },
  "goals": [
    {
      "id": "goal-001",
      "name": "Emergency fund",
      "target": 3000,
      "saved": 500,
      "due": "2027-12-01"
    }
  ]
}
```

The save endpoint returns a `savedAt` timestamp. The API currently saves the complete ledger rather than exposing individual transaction CRUD endpoints; transaction-level operations are performed in the frontend store.

### Error handling

| Status | Meaning |
| --- | --- |
| 400 | Invalid input or malformed JSON |
| 401 | Missing/invalid session or incorrect login credentials |
| 404 | Unknown API endpoint |
| 409 | Duplicate email on registration |
| 413 | Request body too large |
| 429 | Authentication rate limit exceeded |
| 500 | Unexpected server error |

## Database Design

```mermaid
erDiagram
    USER ||--|| LEDGER : owns
    USER {
        ObjectId _id PK
        string email UK
        string passwordHash
        datetime createdAt
        datetime updatedAt
    }
    LEDGER {
        ObjectId _id PK
        ObjectId user FK
        array transactions
        map budgets
        array goals
        datetime createdAt
        datetime updatedAt
    }
```

MongoDB stores users and ledgers in separate collections. A unique user reference in the ledger enforces at most one ledger per user. Transactions and savings goals are embedded arrays; budgets are a map of category names to numeric limits. The API adds the state schema version (`1`) when returning data.

This design suits a small personal finance application that loads its entire state at once. As the dataset grows, separate transaction documents with indexed user references and paginated CRUD endpoints would reduce payload size and enable more targeted updates. The current client save queue does not resolve conflicting edits from multiple devices.

## Financial Calculations

The finance module contains independently testable logic for monthly summaries, category budgets, savings goals and a financial health score.

| Health score component | Maximum points | Basis |
| --- | ---: | --- |
| Savings rate | 50 | Full marks at a savings rate of 20% or greater |
| Budget adherence | 35 | Proportion of configured budgets kept within their limits |
| Goal progress | 15 | Average funding progress across savings goals |
| **Total** | **100** | Combined score |

The score is an application-defined indicator, not a formal financial assessment. All financial records are entered manually; the application does not connect to bank accounts.

## Project Structure

```text
watch-expense/
├── src/
│   ├── charts/             # Custom SVG trend charts
│   ├── components/         # Shared templates and toast notifications
│   ├── data/               # Empty initial state
│   ├── lib/finance.ts      # Financial calculation logic
│   ├── services/           # API, authentication and persistence
│   ├── state/store.ts      # Central state, undo and save queue
│   ├── styles/             # CSS tokens, layouts and components
│   ├── utils/              # Dates, formatting, CSV and math
│   ├── views/              # Dashboard screens and authentication UI
│   ├── main.ts             # Application entry point
│   ├── router.ts           # Hash-based navigation
│   └── types.ts            # TypeScript domain models
├── server/
│   ├── src/
│   │   ├── lib/session.ts  # JWT signing and verification
│   │   ├── middleware/     # Authentication and error handling
│   │   ├── models/         # Mongoose User and Ledger models
│   │   ├── routes/         # Authentication and data endpoints
│   │   ├── app.ts          # Express application factory
│   │   ├── config.ts       # Environment configuration
│   │   ├── db.ts           # MongoDB connection
│   │   ├── index.ts        # Server startup
│   │   └── schemas.ts      # Zod validation schemas
│   ├── .env.example
│   └── package.json
├── tests/                  # Finance and utility unit tests
├── public/
├── vite.config.ts
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22.12 or newer (Node.js 24 recommended by `.nvmrc`)
- npm
- A MongoDB connection string, such as one from MongoDB Atlas

### 1. Clone and install dependencies

```bash
git clone https://github.com/steevet/watch-expense.git
cd watch-expense
npm install
npm --prefix server install
```

### 2. Configure the backend

```bash
cp server/.env.example server/.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Edit `server/.env` with your MongoDB URI and the generated secret:

```dotenv
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_generated_random_secret
PORT=3000
```

The JWT secret must contain at least 32 characters. For Atlas, configure a database user and network access for your development machine. The server uses the `watch-expense` database. Do not commit your `.env` file.

### 3. Run the application

In terminal 1, from the project root:

```bash
npm run server
```

In terminal 2, from the project root:

```bash
npm run dev
```

Open `http://localhost:5173` (or the address printed by Vite), register an account and start entering financial records. The backend defaults to `http://localhost:3000`. If you change its port, update the Vite proxy configuration accordingly.

## Testing and Development

```bash
npm test                       # Run frontend/domain unit tests
npm run test:watch             # Watch for test changes
npm run lint                   # Run ESLint
npm run typecheck              # Frontend TypeScript checks
npm --prefix server run typecheck # Backend TypeScript checks
npm run format:check           # Check formatting
npm run build                  # Type-check and build frontend
npm --prefix server run build  # Compile backend
```

The existing Vitest suite covers monthly income and spending summaries, budget calculations, goal planning, health scoring, empty state creation, date and formatting helpers, HTML escaping and CSV export. Backend authentication and API integration tests are future work.

For local build previews, keep the backend running and use `npm run preview`. A production deployment requires hosting the built frontend and API with appropriate HTTPS and same-origin routing (or an explicitly configured alternative); deployment configuration is not included in this project.

## Future Improvements

- Add transaction-specific CRUD endpoints, pagination and indexed transaction documents.
- Add API integration tests for registration, login, validation and cross-user access isolation.
- Implement optimistic concurrency control to prevent stale multi-device updates.
- Use integer minor currency units or a decimal representation for monetary precision.
- Add password reset, email verification and session revocation.
- Improve date validation and enforce domain-specific constraints on the server.
- Add structured logging, CI/CD, Docker configuration and a production deployment.
- Add application screenshots using fictional financial data.

## Author

**Steeve Toussaint** — [GitHub](https://github.com/steevet)
