# README.md — Inventra

**Inventra** ("Inventory. Simplified.") — a MongoDB-based inventory management system for a fictional electronics retail business in Ghana (GHS).

> Academic project: Advanced Database, University of Mines and Technology, Ghana (Individual). Submission: 15 Dec 2026.

## Stack
- Frontend: React, TypeScript, Vite, project-owned CSS and controls, Lucide, Recharts, TanStack Query and React Router
- Backend: Node.js + Express + TypeScript + official MongoDB Node.js driver (no Mongoose)
- DB: MongoDB Community Server (local) / MongoDB Atlas (cloud)
- Tests: Vitest + Supertest + Playwright

## Prerequisites
- Node.js (v24+), npm
- MongoDB Community Server running locally at `mongodb://127.0.0.1:27017`
- Git

## Safety / Isolation
This project uses ONLY these databases (enforced by allowlist in code/scripts):
- `inventra_db` (app)
- `inventra_test_db` (tests)
- `inventra_benchmark_db` (benchmarks)

It must never touch any other MongoDB database (including `inventorydb`).

## Setup from the repository root
```powershell
npm ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
```

Set `JWT_SECRET` privately to at least 32 random characters and `SEED_ADMIN_PASSWORD` to a unique password (12+ characters, at most 72 bytes). The seed creates `SEED_ADMIN_EMAIL` with `SEED_ADMIN_NAME` on first use. Existing credentials are never reset. Rotate old demo passwords in Settings. A missing/placeholder JWT key in local development produces a temporary key; production and Atlas require a configured private key.

Password recovery requires private `PASSWORD_RESET_HMAC_SECRET` and SMTP values `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`. Keep credentials out of git and use TLS/STARTTLS. Vitest uses mock mail and `inventra_test_db`; live delivery is not claimed.

Run `npm run verify:smtp` to test SMTP connectivity and authentication without sending an email. A successful result does not prove provider acceptance or inbox delivery. Live recovery-message testing must use an inbox explicitly authorized by its owner.

For a **new** installation only:
```powershell
npm run db:init
npm run db:seed
```

For the existing installation:
```powershell
npm run verify:history
npm run dev
```

Open http://127.0.0.1:5173 and sign in using your private account. Vite proxies `/api` to http://localhost:4000; check `/api/v1/health`. Use Products for catalog changes, Inventory for quantity adjustments, Sales for checkout and historical search, and Reports for CSV. On mobile, use More for management and sign-out. Stop with Ctrl+C.

Sales require MongoDB transactions by default. Use a dedicated replica set or [Atlas](docs/deployment/atlas.md). On a local standalone server only, `ALLOW_UNSAFE_STANDALONE_SALES=true` explicitly opts into best-effort compensation; process failures can leave partial records. Keep it false for deployment. Never reconfigure the shared Windows service.

## Scripts
- `npm run dev` — start backend + frontend
- `npm run dev:backend` / `npm run dev:frontend`
- `npm run db:init` ensures validators on new collections and creates indexes. `npm run db:seed` installs fictional data. `npm run verify:history` only reads. Reset is destructive, local-only and requires a matching `CONFIRM_RESET_DB`; it is not part of setup or verification.
- `npm run demo:queries` — academic MongoDB query demos
- `npm run benchmark:indexes`
- `npm run test` / `npm run lint` / `npm run typecheck` / `npm run build`
- `npm run test:postman` (Postman CLI) and `npm test` use disposable local `inventra_test_db`. Run separately. `npm run test:frontend` needs the running app, the historical demo fixture, local login inputs in `.env`, and Edge or `BROWSER_PATH`. See [test results](docs/testing/results.md).
- `npm run verify:smtp` — verify configured SMTP TLS connection and authentication (no message sent).

## Documentation
- `docs/MASTER_SPEC.md` — full master specification
- `REQUIREMENTS.md` — requirement traceability
- `DESIGN_SYSTEM.md` — UI/UX system
- `HISTORY.md` / `PROGRESS.md` / `DECISIONS.md` / `CHANGELOG.md` — project memory

- [Project report and API guide](docs/report.md) · [Part Two](docs/security/part-two.md) · [UI evidence](docs/evidence/ui/final-review/) · [Atlas runbook](docs/deployment/atlas.md)

Live Atlas verification is pending private cluster access. The 2026 demonstration dates are fixed: later rolling windows can legitimately contain no sales. See [progress](PROGRESS.md) for limitations.
