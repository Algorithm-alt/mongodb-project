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
