# FinLedger

An advanced full-stack simulated banking platform built with TypeScript, React, Express, MongoDB, Redis and BullMQ.

FinLedger demonstrates reliable financial transaction processing, secure authentication, asynchronous background jobs and financial analytics through a modern responsive dashboard.

## Live Demo

- Application: Add deployed Render URL
- API Documentation: Add deployed Render URL followed by `/api-docs`

> FinLedger is an educational banking simulation. All transactions use virtual funds. It does not process real money.

## Key Features

- JWT authentication with refresh token rotation
- Role-based access control
- Savings and current account management
- Atomic deposits, withdrawals and transfers
- Double-entry ledger accounting
- Idempotent transaction processing
- Persistent transaction recovery and reconciliation
- Cursor-based transaction history
- Redis caching and distributed rate limiting
- Transactional outbox pattern
- BullMQ background workers
- Lease-based statement processing
- Asynchronous PDF account statements
- Financial analytics and transaction notifications
- Responsive dashboard with light and dark themes

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| State Management | Zustand, TanStack Query |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas, Mongoose |
| Cache | Redis |
| Background Jobs | BullMQ |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Testing | Jest, Supertest |
| Documentation | OpenAPI, Swagger UI |
| DevOps | Docker, GitHub Actions, Render |

## System Architecture

```mermaid
flowchart TD
    A[React Dashboard] --> B[Express API]
    B --> C[(MongoDB Atlas)]
    B --> D[(Redis)]
    C --> E[Transactional Outbox]
    E --> F[BullMQ Queue]
    F --> G[Background Workers]
    G --> C
    G --> H[Notifications and PDF Statements]
```

## Financial Transaction Design

Transactions use MongoDB multi-document transactions to atomically update account balances, create transaction records, persist ledger entries and publish outbox events.

Idempotency keys help prevent duplicate execution when clients retry requests after network failures.

## Background Processing

BullMQ workers handle transaction notifications and PDF statement generation. Statement processing uses atomic lease acquisition and ownership tokens to protect against stale worker writes.

## Project Structure

```text
FinLedger/
├── client/
│   └── src/
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── queues/
│   │   ├── workers/
│   │   └── utils/
│   └── scripts/
├── .github/workflows/
├── Dockerfile
├── compose.yaml
└── render.yaml
```

## Local Development

Clone the repository:

```bash
git clone https://github.com/LokeshGo-615/FinLedger.git
cd FinLedger
```

Install backend dependencies:

```bash
cd server
npm ci
```

Configure environment variables using the provided environment template.

Start the backend:

```bash
npm run dev
```

Start background workers in a separate terminal:

```bash
cd server
npm run worker:dev
```

Start the frontend in another terminal:

```bash
cd client
npm ci
npm run dev
```

## Docker Deployment

Configure the backend environment file and run:

```bash
docker compose up --build
```

## Testing

Backend:

```bash
npm run typecheck
npm run build
npm test
```

Frontend:

```bash
npm run lint
npm run build
```

Integration tests require an isolated test database. Never run them against production data.

## Deployment

The application is designed for containerized deployment using Render, MongoDB Atlas and Redis Cloud.

GitHub Actions validates TypeScript compilation, frontend linting and Docker builds.

## Security

- Password hashing with bcrypt
- Short-lived access tokens
- HttpOnly refresh token cookies
- Refresh token rotation
- Account ownership validation
- Request validation and rate limiting
- Idempotency and transaction reconciliation
- Structured request logging
- Security headers and restricted API caching

## Known Limitations

- Free hosting may suspend inactive services.
- Background jobs are not guaranteed to execute while the service is asleep.
- Redis free-tier persistence and capacity are limited.
- Statement leases do not currently use renewal heartbeats.
- Multi-tab transaction coordination requires further improvement.
- This application has not undergone a professional financial security audit.

## Author

Lokesh Goyal

GitHub: https://github.com/LokeshGo-615