# PROGRESS.md - Inventra Progress Tracker

Last updated: 2026-12-11 (Session 2 continuation)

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
- npm install scripts failed on esbuild postinstall; used --ignore-scripts.
- npm audit: 5 vulns (breaking upgrades) deferred.
- Atlas needs user auth.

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
