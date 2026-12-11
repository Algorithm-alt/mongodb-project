# AGENTS.md — Inventra Project Agent Instructions

## Project Identity
- **Name:** Inventra ("Inventory. Simplified.")
- **Academic title:** Inventra: A MongoDB-Based Inventory Management System
- **Course:** Advanced Database — University of Mines and Technology, Ghana
- **Type:** Individual undergraduate academic project
- **Submission deadline:** 15 December 2026
- **Scenario:** Fictional electronics retail company operating in Ghana (currency: GHS)
- **Repo:** https://github.com/Algorithm-alt/mongodb-project.git
- **Workspace root:** `C:\Users\baido\Documents\COURSE MATERIALS\Year 2\1st Sem\Advanced DB\inventory-management-system` (THIS folder). Never create a nested project root.

## Non-Negotiable Isolation Rules (CRITICAL)
- NEVER modify/delete/rename/reset/overwrite: `C:\Users\baido\Documents\COURSE MATERIALS\Year 2\1st Sem\Advanced DB\InventoryManagementSystem` (separate manual learning project).
- NEVER touch database `inventorydb` or any unrelated MongoDB database.
- NEVER modify global MongoDB configs or Windows services in ways that disrupt the manual learning environment.
- Inventra databases ONLY:
  - `inventra_db` (main application)
  - `inventra_test_db` (automated tests)
  - `inventra_benchmark_db` (index/perf benchmarks)
- All scripts that write/init/migrate/test/seed/delete MUST enforce an explicit DB-name allowlist and refuse any other target.
- All work stays inside this workspace except essential dependency installs / authorized GitHub operations.

## Master Specification
- Full master spec recorded at `docs/MASTER_SPEC.md`. Read it before major work.
- Requirement traceability: `REQUIREMENTS.md`.

## Approved Architecture & Stack
- **Monorepo (npm workspaces):** `frontend/`, `backend/`, `scripts/`, `postman/`, `docs/`.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Lucide React + Recharts + TanStack Query + React Router + React Hook Form + Zod.
- **Backend:** Node.js + Express + TypeScript + official MongoDB Node.js driver (`mongodb`) — NO Mongoose. dotenv, JWT auth, bcrypt, validation middleware. Node native `--watch` for dev (no nodemon).
- **DB:** MongoDB Community Server local (`mongodb://127.0.0.1:27017`), MongoDB Atlas for cloud deployment.
- **Testing:** Vitest (unit/integration), Supertest (API), Playwright (E2E/browser/responsive). Project-local deps only.
- **Package manager:** npm. Check compatibility. Do not `npm audit fix --force`.

## Core Design / UX Direction
- Brand: Inventra, "Inventory. Simplified." Original geometric 3D cube/box logo (mint top, emerald left, pale right). NOT MongoDB leaf.
- Palette: deep forest `#064E3B`, primary emerald `#059669`, accent `#10B981`, mint `#6EE7B7`, bg `#F8FAFC`, surface `#FFFFFF`, text `#0F172A`, border `#E2E8F0`, secondary `#64748B`. Accessible warning/error/info colors. Dark mode: charcoal/deep-green surfaces.
- Typography: Inter. Premium modern enterprise SaaS look. Dark forest-green sidebar, emerald actions, subtle shadows, rounded cards.
- Responsive at 320/375/390/768/1024/1280/1440/1920. WCAG 2.2 AA minded. Light+dark mode persisted.
- No fake stats, no non-functional buttons, no frontend-only mock data for business records.
- Full UI spec in `docs/MASTER_SPEC.md` section 10 and `DESIGN_SYSTEM.md`.

## Data & MongoDB Rules
- Collections (as needed): `products`, `sales`, `users`, `customers`, `stockMovements`, `activityLogs`, `sessions`, `settings`.
- Products: sku (unique), name, category, brand, description, price, stock, reorderLevel, supplier (embedded), tags (array), images, isActive, createdAt, updatedAt.
- Sales: tx id, product ref + snapshots (sku/name/category/priceAtSale), qty, total, customer, paymentMethod, status, user, timestamp. Preserve historical prices.
- Money: integer pesewas (GHS) with explicit `*Pesewas` naming OR Decimal128 consistently — pick one, document it, never float money.
- Demonstrate required Mongo ops: insertOne/Many, updateOne/Many, replaceOne, deleteOne/Many, $set/$inc/$unset/$mul/$push/$pull/$addToSet, find/findOne+projection, comparison/logical/regex/array operators, aggregation stages ($match/$group/$project/$sort/$limit/$lookup/$unwind + accumulators/date ops), sort/limit, bulkWrite ordered+unordered, indexes+explain("executionStats"), cursors (hasNext/next/batchSize), skip/limit + cursor pagination.
- Atomic conditional stock updates for sales; prevent negative stock/overselling. Inspect local topology for transaction support; if replica set needed use isolated project-specific infra only (never touch existing mongod service). Do not silently replace required consistency with unsafe writes.

## Security Rules
- bcrypt password hashing (NOT encryption). JWT/session auth, RBAC (Admin, Inventory Manager, Sales Officer, Viewer) enforced on backend.
- NoSQL injection prevention: never accept arbitrary operators/update expressions/pipelines from untrusted input; allowlist fields/ops; safe regex.
- Rate limiting, request size limits, helmet/secure headers, appropriate CORS, validation (Zod/Joi-like), safe errors, audit logging (no secrets). No secrets in logs/commits.
- .env for secrets; provide `.env.example` only. Never commit real credentials/tokens.

## Coding Conventions
- TypeScript strict where used. Clear module boundaries (routes/controllers/services/repositories).
- Keep MongoDB operations visible/understandable for academic defense.
- No unnecessary abstraction. No comments unless asked. Match existing style.
- Validate all inputs at API boundary. Consistent JSON response shape.

## Testing & Quality
- Run lint, typecheck, tests, build before declaring done/pushing. Do not fabricate results/screenshots/benchmarks.
- Actual browser screenshots of running app for evidence. Test against real backend.
- `npm audit` regularly; resolve safely; no `--force`.

## Git / GitHub Workflow
- Remote: https://github.com/Algorithm-alt/mongodb-project.git (inspect first; preserve history; no force-push).
- Meaningful commits (feat/fix/chore/test/docs/security). Never commit secrets/node_modules/build artifacts/.env.
- Before push: verify remote, inspect status/diff, run relevant tests, check for secrets, update memory files, commit, push, verify remote.

## Session Recovery Protocol (MANDATORY on every session start / agent takeover)
1. Read `AGENTS.md`.
2. Read `HISTORY.md`.
3. Read `PROGRESS.md`.
4. Read `DECISIONS.md`.
5. Read `REQUIREMENTS.md`.
6. Read `DESIGN_SYSTEM.md`.
7. `git status` and recent commits.
8. Inspect project structure.
9. Verify actual implementation state (run/build/tests as needed).
10. Resume from last recorded incomplete task in `PROGRESS.md`.

## Persistent Memory Rules
- Update `HISTORY.md` (append-only, chronological) after significant instructions, milestones, debugging. Never fabricate verbatim transcripts; label summaries. No secrets.
- Update `PROGRESS.md` continuously (completed/in-progress/pending/verified tests/bugs/blockers/next/last commit).
- Record major decisions in `DECISIONS.md`. Features/fixes in `CHANGELOG.md`.
- Keep `REQUIREMENTS.md` traceability current with real evidence.
- Before ending ANY session: update memory files and record exact continuation point.
