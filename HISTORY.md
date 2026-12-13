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

## 2026-12-12 - Session 7 (retrospective audit: UI measurement, requirements, transactions)
- User request: audit what was actually built after the prior frontend session; measure the dashboard at 1440x900, capture fresh screenshots, audit requirements R1-R14/R16-R18 (R15 excluded), verify benchmark and transactions, update HISTORY/PROGRESS. No redesign during audit.
- Read memory/spec files and inspected git. No standalone "strict blueprint" document exists in the repo; `docs/MASTER_SPEC.md` section 10 and commit `3a7e6c8` are the closest evidence.
- Captured 12 fresh Playwright/Edge screenshots + measurements (desktop 1440x900 light/dark, tablet 768x1024, mobile 390x844) to `docs/evidence/ui/current-review/` via new `scripts/audit-ui.mjs`; 0 horizontal overflow at all widths and on main routes.
- Measured dashboard: fixed 240px sidebar, 64px header, 24px content padding, 4x276px KPI grid (card height 130.9px), analytics row 916+220px (299px/296.4px cards); Recent Products starts at y=901.9px, just below the 900px fold.
- Requirement audit via git grep: R1/R2/R5/R6/R7/R9/R10/R11/R12/R13/R21/R22 evidenced. Corrected overclaims: R3 missing `$ne/$nor/$not`; R4 missing `$min/$max`; R18 downgraded to IN PROGRESS because the dashboard date-range select (`DashboardPage.tsx:41,70`) and notification bell (`AppShell.tsx:88`) are non-functional. README is stale.
- Re-ran index benchmark: 5000->428 docs examined (91.4% reduction), keys 0->428, plan SORT+COLLSCAN->FETCH+IXSCAN, identical 428 results; fresh 15ms->4ms (prior 18ms->5ms).
- Transaction verification exposed a bug in `scripts/database/start-replica.ps1`: `Start-Process -ArgumentList` did not quote paths containing spaces, so isolated mongod never started. Fixed quoting; started isolated replica set `inventra_rs` on 127.0.0.1:27018 and verified via a one-off script against `inventra_test_db`: `createSale` returned `transactionMode=mongodb_transaction` (stock 10->7, sale persisted) and an oversell attempt rolled back cleanly (stock stayed 1, no sale/movement). Stopped the isolated mongod afterward.
- Known gaps: seed creates only 2 sales (insufficient history for analytics demos); no Playwright E2E/responsive suite; 2 prod dependency advisories deferred; Atlas blocked; README/report/Part Two outline pending.
- Evidence: `docs/evidence/ui/current-review/*`, `docs/database/index-benchmark.md`, and updated `REQUIREMENTS.md`. No UI redesign performed.

## 2026-12-12 — Session 8, recovery and reconciliation
- Recovered interrupted range/notifications, compact KPIs, category legend, mobile shell, sidebar, seed and browser evidence atop local 1bc761c. User requested verification before seeding, completion, and safe synchronization. Remote main was c3415d6.
- Reproduced PowerShell 5.1 native argument quote loss using Node argv: the quoted batch literal became a bare subtraction expression. Replaced inline shell code with a TypeScript read-only verifier. `npm run verify:history` in inventra_db: 300/300 unique transactions, 737 lines, 1,410 units, 57 products, 794 movements, one seed log, zero errors. 561,505,400 less 4,141,191 = 557,364,209 pesewas. No main DB reseed.
- Replaced delete/reinsert with verify-and-skip; inconsistent batches require investigation. Repeatability test targets the local test DB only.
- Fixed Sunday/Monday mismatch in weekly analytics, bounded UTC ranges, restricted event summaries and mobile bell positioning. Reviewed actual browser captures. Added checks across eight widths including 1024 and 1280.
- Upgraded MongoDB, Zod, Vitest and Playwright after reviewing seven audit findings. Fixed MongoDB 7 typing issues, protected sparse PATCH from Zod 4 defaults, added actual ESLint, cursor pagination, and operator assertions. No Atlas URI or authenticated CLI available; added a guarded checker and Postman template.
- Additional fixes: protected sold-product references, restored stock before handling duplicate standalone retries, enforced current user role and revoked password-change tokens. Connected Sales to server-side filters/page navigation. Reviewed 320px captures, corrected search icon overlap and tested mobile cards, product sorting, historical search, Ctrl+K and logout.
- `npm test` 59/59, `npm run test:postman` 35 requests/17 assertions/zero failures, `npm run test:frontend` 16 dashboard states, `npm run lint`, `npm run typecheck`, `npm run build`, `npm audit` zero findings. Demo query cleanup zero. Final read-only reconciliation unchanged. Evidence, report, Part Two and deployment instructions in docs. Next: sync verified commits using a pinned remote parent, then owner-assisted Atlas check.
- Removed legacy browser script login defaults. Reviewed staged paths and secret scan; lint passed. Local implementation `9712238` was synchronized after a dry run: 109 paths compared against the approved parent and staged hashes verified. Normal push confirmed GitHub main `21b67057529e26fc28795944d79668100f08515293825d12247bc9fe1e1af2d9`. Next independent action is the private Atlas handoff in `docs/deployment/atlas.md`; no local seed required. Remaining visual reference scope is listed under R18.

## 2026-12-12 — Session 11, GitHub Copilot password recovery handover
- Took over interrupted authentication work from OpenCode and verified the existing source baseline before editing.
- Implemented and hardened password recovery: persistent account/IP login throttling, keyed OTP hashing, challenge replacement/invalidation, 15-minute OTP expiry, 60-second resend cooldown, five OTP attempts, five issuances/hour and single-use reset grants.
- Added four responsive recovery screens with six-digit pasteable OTP inputs, countdowns, resend/change-email controls, password visibility and password validation.
- Added mock-mail Vitest coverage and Playwright/Postman recovery coverage. Verified 66/66 Vitest tests, 39 Postman requests/21 assertions, lint, typecheck, build and zero npm audit findings.
- Preserved 300 historical transactions with zero reconciliation errors. Live SMTP remains pending private credentials and is not claimed verified.

## 2026-12-12 — Session 12, live SMTP configuration
- Inspected CMS-CHAT read-only. Found Gmail SMTP (`smtp.gmail.com:587`), authenticated TLS/STARTTLS, configured username/password credentials and matching sender mailbox; secrets and full address were kept out of output.
- Stored SMTP settings in Inventra `.env`, confirmed ignored by Git, and retained/generated the independent password-reset HMAC key without exposing it.
- Updated Inventra Nodemailer sender to display `Inventra`; preserved the existing branded recovery and password-change templates. TLS 1.2+, certificate validation, and required STARTTLS remain enforced.
- `npm run verify:smtp` PASS: Gmail connection and authentication verified. This does not establish message acceptance or inbox delivery; no email was sent.
- Final regression after adding successful resend-after-cooldown and hourly issuance-cap tests: 67/67 Vitest, 39 Postman requests/21 assertions/0 failures, typecheck, lint, production build and zero-vulnerability production audit PASS. Historical verification remains 300/300 unique transactions with zero errors.
- Asked for a user-authorized test recipient. No address was available, so live OTP delivery, resend and full inbox-confirmed recovery remain pending. No CMS-CHAT files or existing Inventra administrator credentials were changed.

## 2026-12-12 — Session 13, generic recovery notice
- User requested a persistent informational notice on verification after initial request and successful resend, with identical wording for registered/unregistered addresses and no claim that email was sent.
- Added the requested conditional wording in a persistent accessible status banner with an informational icon and Inventra green surface. Replaced the unconditional “code sent” copy and masked the email while retaining Change Email.
- Expanded the Playwright browser check to submit registered and unregistered mock requests, compare notice text exactly, resend successfully, and verify the same notice remains. Checked desktop/tablet/mobile in light and dark modes; zero horizontal overflow.
- Backend security controls and SMTP config were unchanged. API tests continue to confirm generic recovery responses and suppression of mail for unknown accounts.

## 2026-12-12 — Session 14, recovery banner spacing
- Reviewed the rendered mobile verification screen after the user reported the informational notice overlapped the “Verify your code” heading.
- Removed the negative top margin and added a browser assertion that the notice begins at least 8px below the heading.
- Fresh Vite/Playwright check passes on desktop, tablet and mobile in both themes; screenshots refreshed. No SMTP or backend security code changed.

## 2026-12-12 — Session 15, Atlas environment preparation
- Prepared a separate `.env.atlas` connection profile and tracked `.env.atlas.example`; preserved the existing local `.env` and did not connect to Atlas or migrate data.
- Confirmed backend and Atlas checker use `MONGODB_URI` with `MONGODB_DB_NAME`; the existing `atlas:check` script loads `.env.atlas`.
- Added explicit ignore/allow rules so `.env.atlas` stays private and `.env.atlas.example` can be tracked. Atlas username is `inventra_app`, target database is `inventra_db`; no password or existing secret was copied or exposed.
- Atlas connection remains unverified until the owner privately replaces the host/password placeholders and allows network access. No application switch or data initialization was performed.
