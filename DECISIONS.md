# DECISIONS.md — Inventra Architectural Decisions

## D-001 — Monorepo with npm workspaces
- **Date:** 2026-12-11
- **Problem:** Need coordinated frontend, backend, scripts, docs in one repo.
- **Alternatives:** separate repos; single package; pnpm/yarn workspaces.
- **Decision:** npm workspaces (`frontend`, `backend`) with root scripts; `scripts/` as plain Node/TS scripts using backend db module.
- **Justification:** npm already installed; simple; Windows-friendly; meets spec.
- **Consequences:** Single `npm install` at root; shared lockfile.

## D-002 — Native MongoDB Node.js driver (no Mongoose)
- **Date:** 2026-12-11
- **Decision:** Use official `mongodb` driver.
- **Justification:** Required by spec; makes Mongo operations visible for academic defense.

## D-003 — Money representation
- **Date:** 2026-12-11
- **Problem:** Avoid floating point money errors.
- **Alternatives:** Decimal128; integer cents/pesewas.
- **Decision:** Integer pesewas (GHS * 100) stored as BSON Int32/Int64 with explicit `*Pesewas` field names (e.g., `pricePesewas`, `totalPesewas`, `unitPricePesewas`). UI formats to GHS.
- **Justification:** Simple, exact arithmetic, easy to demonstrate $mul/$inc; no Decimal128 parsing friction in JS.
- **Consequences:** All money math in integers; formatting helper required.

## D-004 — Auth model
- **Date:** 2026-12-11
- **Decision:** JWT (access token) + bcrypt password hashes; roles `admin`, `inventory_manager`, `sales_officer`, `viewer` enforced server-side. Token stored in httpOnly cookie where feasible, else Authorization header (documented). No plaintext passwords.
- **Justification:** Meets security requirement; simple; stateless.

## D-005 — Local MongoDB topology / transactions
- **Date:** 2026-12-11
- **Decision:** Inspect local topology at runtime. If standalone (no replica set), use atomic single-document conditional updates (`findOneAndUpdate` with stock guard) for sale stock deduction + insert sale with compensating/ordered logic; implement transaction-capable code path when replica set detected. Do NOT reconfigure existing mongod service. Document limitation honestly.
- **Justification:** Spec requires atomic conditional stock updates and asks to inspect topology; must not disrupt existing manual-learning mongod service.

## D-006 — DB name safety allowlist
- **Date:** 2026-12-11
- **Decision:** Central `assertAllowedDbName()` guard used by every script/connection/init/test path; allowed set = {inventra_db, inventra_test_db, inventra_benchmark_db}. Throws hard on mismatch.
- **Justification:** Non-negotiable isolation rule.

## D-007 — Soft delete + permanent delete
- **Date:** 2026-12-11
- **Decision:** Products support `isActive` (soft delete/deactivate) and permanent delete (admin-only, guarded, used for demo with disposable records). Sales/inventory records immutable except allowed status flows.

## D-008 — Git strategy
- **Date:** 2026-12-11
- **Decision:** Init local repo on `main`, add remote origin to specified GitHub repo (empty). Meaningful commits per milestone. No force push. Never commit secrets.

## D-009 — Frontend component system
- **Date:** 2026-12-11
- **Decision:** Tailwind + shadcn/ui-style components (owned in-repo) + Lucide icons + Recharts. Dark mode via class strategy, persisted in localStorage.

## D-010 — Management modules and role-gated navigation
- **Date:** 2026-12-12
- **Decision:** Add customers, reports, activity logs, users, and settings as first-class modules (service + route + page). Sidebar shows a "Management" group filtered by role; mobile keeps 4 primary items plus a "More" sheet. Backend remains the source of truth for RBAC (`admin`, `inventory_manager`); pages degrade to a permission message on 403.
- **Justification:** Preserves a clean 5-slot mobile nav while exposing all modules on desktop/mobile; UI never pretends to authorize.
- **Consequences:** Direct URL access is still guarded by backend 403s; nav visibility is a convenience only.

## D-011 — Settings storage as a single versioned document
- **Date:** 2026-12-12
- **Decision:** Store business settings as one document keyed `key: "app"` in `settings`; merge over `DEFAULT_SETTINGS` on read. Admin-only PATCH; profile and password endpoints operate on the authenticated user.
- **Justification:** Simple, atomic, avoids scattering config keys; defaults keep the app usable before first save.
- **Consequences:** Schema growth is additive; no per-tenant settings (single-tenant academic scope).

## D-012 — User lifecycle safety
- **Date:** 2026-12-12
- **Decision:** Admin-only user CRUD. Never return `passwordHash` (projection). Guard the last active admin against demotion/deactivation/deletion; block self-deletion. Prefer deactivate over delete to preserve audit references.
- **Justification:** Prevents lockout and preserves audit integrity.
- **Consequences:** Additional DB count query on admin mutations.

## D-013 — Reports are computed read models, not stored snapshots
- **Date:** 2026-12-12
- **Decision:** Inventory, sales, product-performance, and stock-movement reports are computed with aggregation pipelines at request time; CSV export streams generated text with GHS formatting from pesewas.
- **Justification:** Always current; demonstrates required aggregation operators; avoids cache invalidation complexity.
- **Consequences:** Report cost grows with data; acceptable at academic dataset size; indexes support the main filters.

## D-014 — API integration testing strategy
- **Date:** 2026-12-12
- **Decision:** Use Vitest + Supertest against the real Express app and a dedicated `inventra_test_db`. Force test env via `backend/vitest.config.ts` (`test.env`), seed known users/products, run files sequentially, and drop the DB in teardown. A hard guard aborts if the connected database is not `inventra_test_db`.
- **Justification:** Exercises real Mongo behavior (unique indexes, validators, atomic stock guards) without external services; enforces isolation.
- **Consequences:** Requires a running local mongod; bcrypt rounds lowered only in tests for speed.

## D-015 — Lockfile repair and deferred dependency upgrades
- **Date:** 2026-12-12
- **Decision:** The committed `package-lock.json` was malformed (duplicate/incomplete entries; `rollup` lacked a version), which broke Vitest startup. Regenerate the lockfile and reinstall. Do NOT run `npm audit fix --force`; record the two production advisories (mongodb driver, zod) and schedule safe, tested upgrades.
- **Justification:** Restores reproducible installs without risky forced breaking changes.
- **Consequences:** Lockfile changes are part of the commit; `npm ci --dry-run` validated consistency.

## D-016 — Postman variable precedence
- **Date:** 2026-12-12
- **Decision:** Keep only inputs (`baseUrl`, admin credentials) in the Postman environment; keep derived values (`token`, `productId`, `customerId`, `userId`) as collection variables set by test scripts.
- **Justification:** Postman environment values shadow collection values; empty env entries silently blanked the token and caused 401s.
- **Consequences:** Collection runs standalone (collection defaults) or with the provided environment.

## D-017 — Historical records and verification (2026-12-12)
- Replacing a batch would change IDs and recalculate snapshots after catalog edits. Verify existing records and skip complete batches; reject partial ones. Test repeated writes only on the test DB. Opening adjustments offset fictional deductions and do not modify current stock. The fixed anchor preserves historical reproducibility over evergreen charts.

## D-018 — Dependency migration and isolation (2026-12-12)
- Upgrade vulnerable runtime and test packages deliberately, replacing implicit PATCH defaults and validating driver changes. Use `/inventory/adjust` for stock edits. Validate the current role and token version on each request at the cost of one indexed lookup. Require explicit credentials for new accounts and isolated CLI runs.

## D-019 — Cross-format synchronization (2026-12-12)
- Replace workspace mirroring with a pinned remote parent and committed path delta. Compare upstream blobs against the reviewed local base after converting Git blob hashes; reject unexpected changes. Publish by normal push from a temporary clone and verify the remote ref. No copying ignored working files.

## D-020 — Password recovery lifecycle (2026-12-12)
- Use persisted account/IP limits and keyed OTP/reset digests. Replacement issuance supersedes the previous challenge and reset grant.
- Use generic recovery responses and mock mail in tests; require private TLS SMTP credentials for live delivery.
- Make reset authorization single-use and no longer than five minutes or the original challenge expiry.

## D-021 — SMTP transport and sender identity (2026-12-12)
- Reuse the existing CMS-CHAT Gmail SMTP transport at `smtp.gmail.com:587` with required STARTTLS and certificate validation. Store credentials only in the gitignored local `.env`.
- Use `Inventra` as the Nodemailer sender display name while preserving Inventra email templates. Distinguish successful SMTP authentication from provider message acceptance and inbox delivery.
- Do not send live recovery mail until the user supplies an authorized test inbox; do not assume the configured sender mailbox is an authorized recipient.

## D-022 — Separate Atlas environment profile (2026-12-12)
- Keep the working local MongoDB target in `.env`; prepare Atlas settings in a separately ignored `.env.atlas` and provide a tracked placeholder-only `.env.atlas.example`.
- Use the backend's existing `MONGODB_URI` and `MONGODB_DB_NAME` settings, with the Atlas URI constrained to the `inventra_app` user and `inventra_db`.
- Do not let dotenv fallback silently import local SMTP credentials into the Atlas profile; mail fields remain blank until privately configured for an Atlas deployment.
- Do not switch the app, migrate data, initialize Atlas, or attempt a connection before the owner privately completes the URI.
