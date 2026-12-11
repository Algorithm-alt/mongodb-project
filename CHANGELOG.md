# CHANGELOG.md — Inventra

## [Unreleased] - 2026-12-11
### Added
- Project workspace initialized with persistent memory files (AGENTS.md, HISTORY.md, PROGRESS.md, DECISIONS.md, REQUIREMENTS.md, DESIGN_SYSTEM.md).
- Master specification recorded (`docs/MASTER_SPEC.md`).
- Initial directory skeleton and .gitignore/.env.example.
## 2026-12-11
- Added sales idempotency key support (partial unique index per user), duplicate-safe sale creation, and transaction-mode reporting.
- Standalone compensating sale fallback is now explicitly gated by ALLOW_UNSAFE_STANDALONE_SALES=true; default behavior refuses unsafe standalone multi-document sales.
- Added scripts/git-sync-sha256.ps1 for safe SHA-1 local / SHA-256 remote workspace sync (no force-push).
