# PROGRESS.md - Inventra Progress Tracker

Last updated: 2026-12-12 (Session 15)

## Session 15 — Atlas environment preparation
- [x] Identified backend MongoDB settings: `MONGODB_URI` and `MONGODB_DB_NAME`.
- [x] Added private `.env.atlas` and placeholder-only `.env.atlas.example`; local `.env` was preserved.
- [x] Confirmed Atlas profile/example ignore behavior is explicit; documented the existing `npm run atlas:check` command and Node `--env-file` loading.
- [x] Kept Atlas user/database scoped to `inventra_app` / `inventra_db`; no migration, DB initialization or Atlas connection attempted.
- [x] Committed as `b94e1ca` and safely synchronized; remote main verified at `9e143853f4e26da61afe27c8967b6ed662899ce8c5062c0790cd9f2e69b95562`.
- [ ] Owner privately fills the Atlas cluster host and URL-encoded password, then runs `npm run atlas:check`. Atlas connectivity is not yet verified.

## Session 14 — recovery banner spacing
- [x] Corrected the informational card overlapping the verification heading; preserved the notice and layout at all supported test widths.
- [x] Added an explicit Playwright vertical-spacing assertion; desktop/tablet/mobile in light/dark pass on a fresh Vite process.
- [ ] Commit and safely synchronize spacing fix.

## Session 13 — conditional password recovery notice
- [x] Persistent account-neutral information banner added to Verify Code screen; copy avoids claiming that a message was sent.
- [x] Email stays masked; Change Email works; successful resend leaves the same banner visible.
- [x] Browser regression confirms identical feedback for registered/unregistered mocked submissions and after resend on desktop, tablet and mobile in both themes.
- [x] Commit `b8a0aad` and safe GitHub synchronization verified.

## Session 11 — password recovery
- [x] Audited and completed secure password recovery backend/frontend.
- [x] Account/IP login throttling, keyed OTP, expiry/resend/attempt/issuance limits and reset replay/session invalidation implemented.
- [x] Forgot, Verify, Reset and Success recovery screens implemented.
- [x] 67/67 Vitest, 39 Postman requests/21 assertions, lint, typecheck, build and audit pass.
- [x] Configure private SMTP and PASSWORD_RESET_HMAC_SECRET in the gitignored local environment; live email delivery unverified.

## Session 12 — SMTP integration
- [x] Reused CMS-CHAT's Gmail SMTP configuration in ignored Inventra `.env` (no CMS-CHAT files changed).
- [x] `npm run verify:smtp`: TLS connection and authentication PASS; Inventra sender display name configured.
- [x] Regression status after integration: backend 67/67 tests, typecheck, lint, npm audit (0 vulnerabilities) PASS.
- [ ] Message acceptance/inbox delivery and end-to-end live recovery await an authorized test recipient. No email was sent; do not assume the sender mailbox is an authorized recipient.

## Session 8 — recovery
- [x] Recovered changes from local 1bc761c; `npm run verify:history` passed without seeding (300 unique sales and 794 movements).
- [x] Full-document repeatability and damaged batch rejection on isolated test DB. 59/59 Vitest, Postman 35 requests/17 assertions/0 failures, Playwright 8 widths in light/dark, lint, typecheck, production builds and audit (zero findings) passed. See `docs/testing/results.md`.
- [x] Dashboard refinements, usable historical sale search, mobile cards, R3/R4/R13, dependency upgrade, Atlas validation and runbook, report and Part Two outline.
- [ ] Owner action: configure `.env.atlas` privately; run `npm run atlas:check` per `docs/deployment/atlas.md`. Never use a live DB for Postman writes. Additional visual-reference features are tracked at R18.
- [x] Implementation `9712238` published and verified at remote `21b67057529e26fc28795944d79668100f08515293825d12247bc9fe1e1af2d9` after checking parent `c3415d6`. For subsequent sessions use the latest synchronized local and remote tips as the next comparison pair. Earlier sessions below are historical, not the current task list.

## Session 7 — retrospective audit (2026-12-12)
- [x] Captured 12 fresh screenshots + measurements at 1440/768/390 (`docs/evidence/ui/current-review/`); 0 horizontal overflow.
- [x] Audited requirements R1–R14/R16–R18 with code grep; corrected R3 (missing `$ne/$nor/$not`), R4 (missing `$min/$max`), R18 (non-functional date-range select + notification bell).
- [x] Re-verified index benchmark: 5000→428 docs examined (91.4%), 15→4 ms, SORT+COLLSCAN→FETCH+IXSCAN.
- [x] Fixed `scripts/database/start-replica.ps1` argument quoting; verified MongoDB transactions on isolated `inventra_rs` :27018 (commit + clean rollback); stopped replica set.
- [ ] Fix/add missing operators; make non-functional controls functional; Playwright E2E; final README/report; Atlas.

## Session 6 — completed/verified
- [x] Backend modules: customers, reports (inventory/sales/product-performance/stock-movements + CSV), activity-logs, users, settings; services+routes+validators, RBAC; mounted in route index.
- [x] Frontend pages: Customers, Reports, Activity Logs, Users, Settings; lazy routes; role-gated "Management" nav (desktop groups + mobile "More" sheet).
- [x] Live API smoke tests for new endpoints + CSV + customer CRUD + viewer RBAC (403 on reports/activity/users).
- [x] Vitest+Supertest suite: 48/48 PASS against isolated inventra_test_db (forced test env + DB guard + teardown).
- [x] Repaired corrupted root rollup and regenerated package-lock.json (rollup 4.70.2); `npm ci --dry-run` OK.
- [x] Postman collection + environment; CLI run: 34 requests, 15 assertions, 0 failures.
- [x] npm audit (prod): 2 advisories (mongodb driver critical, zod high) require breaking upgrades; deferred (no --force), documented.
- [x] Verified: backend typecheck PASS, frontend typecheck PASS, Vite production build PASS, vitest PASS.

## Next Action
1. Add missing operators (`$ne/$nor/$not/$min/$max`) and make dashboard date-range select + notification bell functional (or remove them).
2. Build Playwright E2E/responsive suite; add sales history seeding for meaningful analytics.
3. Safe dependency upgrade assessment; final README/report; Atlas when credentials available.
4. Continuation point: close R3/R4/R18 gaps, then final documentation pass.

## Earlier status (Session 2-4)

## Current Status
- Phase: 2/3 in progress (DB initialized/seeded; core backend APIs started)
- Foundation committed locally (5ae55f7). Backend core typechecked. Frontend scaffold only.

## Completed
- [x] Isolation confirmed (InventoryManagementSystem/inventorydb untouched)
- [x] Env verified (Node/npm/git/mongod/mongosh)
- [x] Memory files + spec/traceability created
- [x] Git init + remote; npm workspaces scaffold
- [x] Backend scaffold (Express+TS+native mongodb, DB allowlist, health, schema/index bootstrap)
- [x] Frontend scaffold pinned (Vite 6.4.6, TS 5.8.3); deps installed (lockfile; --ignore-scripts workaround)
- [x] Backend typecheck PASS; frontend typecheck+build PASS
- [x] Local commits 5ae55f7, 960b9a1
- [x] Mongo local standalone verified; db:init PASS (inventra_db); db:seed PASS (admin+60 products+2 customers)
- [x] Auth/products/inventory/sales/analytics APIs implemented + backend typecheck PASS
- [x] Sales hardening: idempotency key (partial unique index), duplicate-safe create, transaction-mode reporting; standalone compensating fallback gated by ALLOW_UNSAFE_STANDALONE_SALES
- [x] Sales smoke test PASS (supertest, inventra_db): 201/201 sameId=true, stock 30->29 once, oversell 409 INSUFFICIENT_STOCK
- [x] Git sync workaround: scripts/git-sync-sha256.ps1 (no force-push); remote main has equivalent content

## In Progress / Pending
- [ ] Commit+sync sales-hardening/memory changes via SHA-256 sync helper
- [ ] Frontend real UI wired to API (logo/auth/shell/dashboard/products/inventory/sales/analytics)
- [ ] Remaining modules (customers/reports/users/activity-logs/settings) + demo/benchmark scripts + Postman + tests + docs/evidence + Atlas

## Known Bugs / Blockers
- Direct push from local SHA-1 repo to SHA-256 remote fails; use scripts/git-sync-sha256.ps1.
- npm audit (prod): 2 advisories (mongodb driver critical, zod high) require breaking upgrades; deferred per no-force rule.
- Atlas needs user auth.
- Nested `npm run` broken by stray `C:\Users\baido\node_modules\.bin\npm`; use workspace binaries directly.

## Next Action
1. Commit and sync current sales-hardening/docs changes.
2. Build professional frontend (logo, auth, shell, dashboard, products) wired to real APIs.
3. Continue with inventory/sales/analytics UI then remaining backend modules/tests/docs.

## 2026-12-11 (session 4)
- [x] Frontend wired to real APIs (auth/dashboard/products/inventory/sales/analytics), Inventra branding/logo, responsive shell, dark mode.
- [x] Local servers run: backend http://localhost:4000, frontend http://localhost:5173. Login verified.
- [x] UI screenshots captured (Playwright+Edge) in docs/evidence/ui/ (login/dashboard/products/add/edit/preview/inventory/adjust/sales/record-sale/analytics/light/dark/mobile/tablet).
- [x] Responsive overflow check PASS (0 overflow) for desktop 1440, tablet 768, mobile 390 across /,/products,/products/new,/inventory,/sales,/analytics.
- [x] Browser smoke PASS: create product, duplicate SKU rejected, edit, search, record sale, delete (disposable record cleaned).
- [x] Frontend typecheck+build PASS; route lazy-loading added.
- [ ] Remaining: customers/reports/users/activity-logs/settings, full CRUD/ops coverage, Mongo demo scripts (bulkWrite/cursors/operators/replace/update/delete demos), index benchmark evidence, Postman collection+run, Atlas, security hardening/audit notes, full automated tests, full docs/evidence.
