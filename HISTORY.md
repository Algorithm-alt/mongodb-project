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

## 2026-12-12 - Session 5 (resume: demo scripts + index benchmark + dashboard polish)
- Session recovery performed: read AGENTS/HISTORY/PROGRESS/DECISIONS/REQUIREMENTS/DESIGN_SYSTEM/MASTER_SPEC; git status/log; inspected implementation.
- Found uncommitted prior work: Mongo demo-query script, index benchmark script, dashboard redesign, Logo/AppShell/index.css refinements.
- Diagnosed environment issues: (a) nested `npm run` picks up a stray broken `C:\Users\baido\node_modules\.bin\npm` shim via npm ancestor-bin PATH injection; worked around by invoking workspace binaries directly. (b) root Vite's esbuild 0.25.12 lacked `@esbuild/win32-x64` (from earlier --ignore-scripts install); installed the optional platform binary; frontend production build now PASS.
- Fixed benchmark script: previous filter matched 0 docs (all "Laptops" were generated inactive). Rewrote data generation + explain extraction. New run returns 428 docs; docs examined 5000 -> 428 (91.4% reduction), plan SORT+COLLSCAN -> FETCH+IXSCAN, same result count.
- Verified demo:queries PASS (all required CRUD/ops/aggregation/bulk/cursor demos, self-cleaning, leftover 0).
- Fixed sidebar logo contrast regression (dark sidebar now gets `<Logo light />`).
- Verified: backend typecheck PASS, frontend typecheck PASS, frontend production build PASS.
- Recorded evidence docs/database/mongodb-demos.md and docs/database/index-benchmark.md.

## 2026-12-12 - Session 6 (management modules + tests + Postman + dependency repair)
- Added backend modules: customers, reports (inventory/sales/product-performance/stock-movements + CSV), activity-logs, users, settings; services + routes, RBAC, Zod validation; all mounted in `routes/index.ts`.
- Added frontend pages: Customers, Reports, Activity Logs, Users, Settings; lazy routes in `App.tsx`; role-filtered "Management" nav group + mobile "More" sheet in `AppShell.tsx`; fixed missing `section-title` styling by inlining.
- API smoke tests (PowerShell, live backend): new endpoints 200; CSV exports `text/csv`; customer create/update/detail/delete round trip; viewer RBAC 200 on customers/settings and 403 on reports/activity/users; settings PATCH admin-only; temp records cleaned.
- Added Vitest+Supertest integration suite (`backend/tests/api.test.ts`, 48 tests) against `inventra_test_db` with forced test env in `backend/vitest.config.ts`, seeded users/products, teardown; hard DB-name guard. All pass.
- Diagnosed dependency breakage: root `node_modules/rollup` lacked `package.json` and `package-lock.json` was malformed (rollup entry missing version) → Vitest failed to start. Regenerated lockfile (`npm install`; rollup 4.70.2); `npm ci --dry-run` passes; originals backed up under `%TEMP%`.
- Created `postman/Inventra.postman_collection.json` (12 folders, all modules, cleanup last) + `Inventra.postman_environment.json`. First CLI run returned 401s because empty environment values shadowed collection variables; fixed by keeping only inputs in the environment. Final run: 34 requests, 15 assertions, 0 failures (~4.9s).
- npm audit (prod): 2 advisories requiring breaking upgrades (mongodb driver critical, zod high); deferred, no `--force`; recorded in REQUIREMENTS/DECISIONS.
- Verified: backend typecheck PASS, frontend typecheck PASS, Vite production build PASS, vitest 48/48 PASS.

## 2026-12-12 00:11 - Session 4 (frontend + browser QA)
- Built professional frontend (real API): logo, login, protected shell (forest sidebar/topbar/mobile nav/dark mode), dashboard/products/add-edit/preview/inventory/adjust/sales/record-sale/analytics pages.
- Fixed Vite dev config issue (removed tailwindcss/vite plugin dependency; used plain CSS). Added route lazy-loading (build chunk split).
- Started local servers (backend :4000, frontend :5173) and captured Playwright+Edge screenshots to docs/evidence/ui/ (19 images incl. desktop/tablet/mobile/light/dark).
- Responsive overflow check (desktop/tablet/mobile across main routes): overflow fixed to 0 after CSS min-width/table-wrap fixes.
- Browser smoke workflow PASS: login, create product, duplicate SKU rejected, edit, search, record sale (toast showed INV tx), delete. Used disposable test product; cleaned up.
- Frontend typecheck/build PASS.
