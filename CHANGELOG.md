# CHANGELOG.md — Inventra

## 2026-12-12 — Atlas environment preparation
- Added isolated `.env.atlas` and a tracked placeholder template; preserved local `.env` and documented private connection setup.
- Explicitly ignored the private Atlas profile while allowing only its placeholder example to be tracked.
- No live Atlas connection, application switch or data migration was performed.

## 2026-12-12 — Account-neutral recovery notice
- Added a persistent conditional password-recovery information banner after code requests and resends, without confirming email delivery or account existence.
- Kept the destination email masked and added registered/unregistered/resend UI assertions across desktop, tablet and mobile themes.
- Adjusted vertical spacing so the banner does not overlap the verification heading.

## 2026-12-12 — Password recovery handover
- Added and hardened forgot/verify/reset flows with persistent account/IP throttling, keyed OTP hashing, challenge replacement, resend/expiry limits and single-use reset grants.
- Added four responsive recovery screens with OTP paste, countdowns, resend/change-email controls and password visibility.

## 2026-12-12 — SMTP integration
- Configured local ignored environment for Gmail SMTP with authenticated STARTTLS and certificate verification. Inventra sender display name is applied; templates remain Inventra-branded.
- Added an SMTP connection/authentication verifier. Live message acceptance and inbox delivery remain unverified pending an authorized recipient.

## 2026-12-12 — Recovery and final review
- Reconciled 300 fictional sales and added a read-only verifier, non-destructive repeat seeding and isolated idempotency tests.
- Added daily/weekly dashboard filters, notification summaries, full category lists, mobile cards, server-side sales search and pagination, and responsive Playwright checks.
- Added cursor API, query/aggregation assertions, sparse-update protection, password invalidation, concurrent retry compensation and deletion guards. Upgraded MongoDB, Zod, Vitest and Playwright; npm audit returned zero findings.
- Added a disposable Postman runner, Atlas preflight and private setup instructions, report, research outline, test evidence and guarded Git synchronization.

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
- Added retrospective UI audit: 12 fresh screenshots + measurements at 1440/768/390 in `docs/evidence/ui/current-review/` (new `scripts/audit-ui.mjs`); 0 horizontal overflow.
- Verified atomic sales on an isolated replica set (`inventra_rs`, port 27018): `transactionMode=mongodb_transaction`, commit + clean oversell rollback.
- Fixed `scripts/database/start-replica.ps1` argument quoting so paths with spaces no longer prevent mongod startup.
- Corrected requirement matrix overclaims (R3 operators, R4 accumulators, R18 non-functional controls).

## 2026-12-11
- Added sales idempotency key support (partial unique index per user), duplicate-safe sale creation, and transaction-mode reporting.
- Standalone compensating sale fallback is now explicitly gated by ALLOW_UNSAFE_STANDALONE_SALES=true; default behavior refuses unsafe standalone multi-document sales.
- Added scripts/git-sync-sha256.ps1 for safe SHA-1 local / SHA-256 remote workspace sync (no force-push).
