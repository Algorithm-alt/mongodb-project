# HISTORY.md — Inventra Project History (Append-only)

> Summaries of significant instructions, decisions, actions, and results. Not verbatim transcripts. No secrets.

## 2026-12-11 — Session 1 (initial)

### User request (summary)
- User provided the full "INVENTRA — MASTER DEVELOPMENT SPECIFICATION" and instructed autonomous, end-to-end delivery of the Inventra inventory management system in the current workspace.
- Key constraints emphasized: individual project; workspace root is this folder; never touch `C:\Users\baido\Documents\COURSE MATERIALS\Year 2\1st Sem\Advanced DB\InventoryManagementSystem` or its `inventorydb`; use only `inventra_db` / `inventra_test_db` / `inventra_benchmark_db`; native MongoDB driver (no Mongoose); React+TS+Vite+Tailwind+shadcn+Recharts+TanStack Query+RHF+Zod frontend; Node+Express+TS backend; local Mongo `mongodb://127.0.0.1:27017`; Atlas deployment; Postman; testing; GitHub pushes to https://github.com/Algorithm-alt/mongodb-project.git; persistent memory files; no fake evidence.

### Actions performed
- Inspected workspace (empty except AGENTS.md pre-existed from environment) and confirmed environment: Node v24.16.0, npm 11.13.0, git 2.53.0.windows.1, mongod v8.3.2, mongosh 2.14.1.
- Confirmed remote repo `https://github.com/Algorithm-alt/mongodb-project.git` exists but has no commits/heads (empty). 
- Confirmed sibling manual-learning project exists at `...\Advanced DB\InventoryManagementSystem` (contains node_modules/postman etc.) — will not be touched.
- Created project memory/docs skeleton: `AGENTS.md`, `HISTORY.md` (this file), `PROGRESS.md`, `DECISIONS.md`, `CHANGELOG.md`, `DESIGN_SYSTEM.md`, `REQUIREMENTS.md`, `README.md`, `docs/MASTER_SPEC.md`, `.gitignore`, `.env.example`, and docs/scripts/postman directories.

### Decisions
- Recorded in `DECISIONS.md` (stack/architecture/money/topology/git strategy).

### Errors / blockers
- Remote repo empty (no existing history to preserve) — will initialize locally and push.
- Atlas/GitHub auth may require user action later.

### Next intended action
- Initialize git, npm workspaces monorepo, scaffold backend+frontend, install deps, implement DB layer and backend core, then frontend, then tests/docs.

## 2026-12-11 - Session 2 continuation
- Commit 5ae55f7 created locally. Push to GitHub failed: remote does not support this repository hash algorithm (no push completed).
- MongoDB local verified standalone. db:init + db:seed PASS on inventra_db only (admin + 60 products + 2 customers). inventorydb untouched.
- Backend implemented/typechecked: auth JWT+bcrypt+RBAC, products CRUD/filter/sort/pagination, inventory atomic stock adjust+movements, sales create/list with atomic stock guard (tx path or compensating fallback), analytics dashboard.
- Frontend UI not wired yet; HTTP smoke test next.


## 2026-12-11 22:23 - Session 3 (sales hardening + sync)
- Hardened sales: idempotencyKey (optional, unique per user via partial index), transaction-mode detection/reporting, standalone compensating fallback explicitly gated by ALLOW_UNSAFE_STANDALONE_SALES=true (not atomic; disabled by default).
- Verified smoke test (supertest against real app/inventra_db, standalone fallback enabled): first sale 201, duplicate idempotent request 201 same sale id, stock decremented once (30->29), oversell 409 INSUFFICIENT_STOCK. Cleanup restored stock/removed test records.
- Git sync: remote uses SHA-256 object format while local repo is SHA-1; direct push fails. Added scripts/git-sync-sha256.ps1 (safe snapshot sync, no force-push, excludes .git/.env/node_modules/dist/.git-backup/.mongo). Remote main contains equivalent content.
- Pending: commit/sync these hardening+memory changes; build real frontend wired to APIs; remaining modules/tests/docs/Atlas.

## 2026-12-12 00:11 - Session 4 (frontend + browser QA)
- Built professional frontend (real API): logo, login, protected shell (forest sidebar/topbar/mobile nav/dark mode), dashboard/products/add-edit/preview/inventory/adjust/sales/record-sale/analytics pages.
- Fixed Vite dev config issue (removed tailwindcss/vite plugin dependency; used plain CSS). Added route lazy-loading (build chunk split).
- Started local servers (backend :4000, frontend :5173) and captured Playwright+Edge screenshots to docs/evidence/ui/ (19 images incl. desktop/tablet/mobile/light/dark).
- Responsive overflow check (desktop/tablet/mobile across main routes): overflow fixed to 0 after CSS min-width/table-wrap fixes.
- Browser smoke workflow PASS: login, create product, duplicate SKU rejected, edit, search, record sale (toast showed INV tx), delete. Used disposable test product; cleaned up.
- Frontend typecheck/build PASS.
