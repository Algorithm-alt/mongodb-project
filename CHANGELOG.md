# CHANGELOG.md — Inventra

## [Unreleased] - 2026-12-11
### Added
- Project workspace initialized with persistent memory files (AGENTS.md, HISTORY.md, PROGRESS.md, DECISIONS.md, REQUIREMENTS.md, DESIGN_SYSTEM.md).
- Master specification recorded (`docs/MASTER_SPEC.md`).
- Initial directory skeleton and .gitignore/.env.example.

## 2026-12-12
- Added customers, reports (with CSV export), activity logs, users, and settings backend modules (services + routes + RBAC).
- Added Customers, Reports, Activity Logs, Users, and Settings pages with role-gated "Management" navigation and mobile "More" sheet.
- Added Vitest + Supertest integration suite (48 tests) against an isolated `inventra_test_db`.
- Added Postman collection + environment covering all endpoint groups; CLI run 34 requests / 15 assertions / 0 failures.
- Repaired corrupted lockfile/node_modules (rollup) to restore reproducible installs and test startup.
- Added executable MongoDB operations demo script (`npm run demo:queries`) covering insert/update/replace/delete, operators, aggregation, bulkWrite, cursors; self-cleaning and DB-allowlisted.
- Added reproducible index benchmark (`npm run benchmark:indexes`) on isolated `inventra_benchmark_db` using `explain("executionStats")`; fixed dataset/filter so it returns meaningful results (91.4% docs-examined reduction with compound index).
- Redesigned dashboard (KPI cards, segmented sales trend, category donut/legend, low-stock alerts, activity timeline, insights, recent products) with real API data.
- Refined brand logo, app shell (profile menu, theme toggle, mobile topbar, MongoDB badge) and responsive CSS.
- Fixed sidebar logo contrast on dark sidebar.
- Recorded index-benchmark and MongoDB-demo evidence docs.

## 2026-12-11
- Added sales idempotency key support (partial unique index per user), duplicate-safe sale creation, and transaction-mode reporting.
- Standalone compensating sale fallback is now explicitly gated by ALLOW_UNSAFE_STANDALONE_SALES=true; default behavior refuses unsafe standalone multi-document sales.
- Added scripts/git-sync-sha256.ps1 for safe SHA-1 local / SHA-256 remote workspace sync (no force-push).
