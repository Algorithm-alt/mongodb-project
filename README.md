# README.md — Inventra

**Inventra** ("Inventory. Simplified.") — a MongoDB-based inventory management system for a fictional electronics retail business in Ghana (GHS).

> Academic project: Advanced Database, University of Mines and Technology, Ghana (Individual). Submission: 15 Dec 2026.

## Stack
- Frontend: React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Lucide + Recharts + TanStack Query + React Router + React Hook Form + Zod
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

## Setup (after scaffolding is complete)
```powershell
npm install
Copy-Item .env.example .env
# edit .env with safe local values
npm run db:init
npm run db:seed
npm run dev
```

## Scripts (planned)
- `npm run dev` — start backend + frontend
- `npm run dev:backend` / `npm run dev:frontend`
- `npm run db:init` / `npm run db:seed` / `npm run db:reset`
- `npm run demo:queries` — academic MongoDB query demos
- `npm run benchmark:indexes`
- `npm run test` / `npm run lint` / `npm run typecheck` / `npm run build`

## Documentation
- `docs/MASTER_SPEC.md` — full master specification
- `REQUIREMENTS.md` — requirement traceability
- `DESIGN_SYSTEM.md` — UI/UX system
- `HISTORY.md` / `PROGRESS.md` / `DECISIONS.md` / `CHANGELOG.md` — project memory

## Status
Initial scaffold in progress. See `PROGRESS.md`.
