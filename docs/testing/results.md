# Inventra verification — 12 December 2026

## Latest recovery/SMTP verification

| Command | Observed result |
| --- | --- |
| `npm test` | Vitest 67/67 across two files. Includes recovery enumeration, OTP attempts/expiry, resend cooldown and post-cooldown replacement, five-issuance limit, invalidated previous challenge, concurrent reset replay and session invalidation. Mail is mocked. |
| `npm run test:recovery-ui` | Registered and unregistered mocked submissions produce byte-identical persistent notice text; successful resend preserves it. Verified 1440/768/390 widths in light and dark themes, including masked email, Change Email, and at least 8px between heading and notice. |
| `npm run verify:smtp` | Gmail SMTP connection and authentication passed over required STARTTLS with certificate validation. This command sends no email and does not prove message acceptance or inbox delivery. |
| `npm run test:postman` | Recovery collection run: 39 requests, 21 assertions, 0 failures. Recovery negative requests accept the expected unconfigured mail/HMAC state. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `npm audit --omit=dev` | Pass; production dependency audit reports zero vulnerabilities. |
| `npm run verify:history` | Read-only `inventra_db`: 300 unique historical transactions, 57 referenced products, 794 movements, zero errors; totals unchanged. |

No live email was sent because a user-authorized recipient was not available. Provider message acceptance and inbox delivery are therefore not verified. The live OTP/reset workflow remains pending that recipient.

Windows PowerShell 5.1, Node 24.16, local MongoDB Community. Run from the root, with a disposable local test database. Never run the two database test commands concurrently.

| Command | Observed result |
| --- | --- |
| `npm run verify:history` | Read-only `inventra_db` batch `historical-v1`: 300 distinct expected IDs, 57 referenced products, 737 lines, 1,410 units, 794 movements, 1 activity record; zero errors. |
| `npm test` | Vitest 5.1.2, 59/59 across two files. Real MongoDB validators, duplicate SKU, auth, RBAC, product and user lifecycle, sparse PATCH, concurrency, oversell, stock, sales, dashboard, reports, tied cursor timestamps and repeatable history. |
| `npm run test:postman` | Postman CLI 1.98.0, 35 requests, 17 assertions, 0 failures. A local API on an ephemeral port and temporary account use empty `inventra_test_db`. Expected negatives include 400 for invalid range and 409 deleting a sold product. |
| `npm run demo:queries` | Complex query returned 2; duplicate 11000 plus one successful unordered insert; cleanup 0 remaining. [Details](../database/mongodb-demos.md). |
| `npm run lint`, `npm run typecheck`, `npm run build` | ESLint checks, both TypeScript workspaces and production compilation passed. Vite transformed 2,915 modules. |
| `npm audit`, `npm ci --dry-run --ignore-scripts --no-fund --no-audit` | Zero reported vulnerabilities after migration; install planning passed. This was not a fresh-machine installation. |
| `npm run test:frontend` | Real Edge/Playwright login and dashboard, 8 widths × light/dark, 0 horizontal overflow, no clipped KPI values or category names; 57 active products in 8 categories. |

## History reconciliation

The shell failure was reproducible: `node -p 'process.argv[1]' 'value="historical-v1"'` printed `value=historical-v1`. PowerShell's native argument conversion stripped embedded quotation marks, so `mongosh --eval` treated the batch as identifiers separated by minus. Backslash also does not escape PowerShell variable interpolation. `verify-history.ts` runs via `tsx` and never passes JavaScript through `--eval`.

The verifier uses original sale prices. Subtotal 561,505,400 − discounts 4,141,191 = 557,364,209 pesewas. It pairs each line with exactly one stock deduction, checks each opening delta against units sold per product, checks running balances and later recorded changes, then compares current stock. The single seed log describes the batch, not 300 individual user actions. The repeat test compares full documents including IDs after two runs **only in the test DB**, then removes a movement there and verifies rejection without mutation. An interrupted first seed on standalone may need manual reconciliation; never reset or replay it blindly.

## Browser evidence

[Measurements](../evidence/ui/final-review/measurements.json) cover 320×640, 375×812, 390×844, 768×1024, 1024×768, 1280×720, 1440×900 and 1920×1080. KPI heights were 150px on phones and 132px elsewhere. Tablet charts share a row; phones stack. `viewport-*` captures actual sticky navigation; for full-page `dashboard-*` captures only, Playwright positions the fixed bottom bar at the end of the document to avoid covering content. The test checks panel bounds and Escape dismissal on mobile, alert navigation, Revenue/Units, product category and sort, second sales page and transaction search, Ctrl+K and sign-out. Screenshots use fictional local data. The pre-refinement review omits the legacy login image containing the old demo hint.

7/30/90-day chart sums matched API revenue, orders and units. The UI showed GH₵199.9K, GH₵940.4K and GH₵2.72M. These are time-dependent, include all qualifying sales and are not assertions about the fictional batch alone. Earlier replica-set and [benchmark](../database/index-benchmark.md) evidence predates the driver migration. Live Atlas and an independent accessibility audit remain unverified.
