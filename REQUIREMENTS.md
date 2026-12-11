# REQUIREMENTS.md — Inventra Requirement Traceability Matrix

Legend: Status = NOT STARTED | IN PROGRESS | DONE | BLOCKED | N/A

| ID | Requirement (summary) | Status | Evidence (files/endpoints/scripts) | Tests / Result | Notes |
|---|---|---|---|---|---|
| R1 | Insertion/Updating/Deleting: insertOne/Many, updateOne/Many, replaceOne, deleteOne/Many, $set/$inc/$unset/$mul/$push/$pull/$addToSet; soft+hard delete | NOT STARTED |  |  |  |
| R2 | Finding documents: find, findOne, filters, projection, embedded docs, arrays, aggregation-based retrieval | NOT STARTED |  |  |  |
| R3 | Operators/complex queries: $eq/$ne/$gt/$gte/$lt/$lte/$in/$nin/$and/$or/$nor/$not/$regex/$all; safe case-insensitive search | NOT STARTED |  |  |  |
| R4 | Aggregation: revenue, avg price, top-selling, inventory value, counts by category, sales by category, monthly sales, low-stock stats; $match/$group/$project/$sort/$limit/$lookup/$unwind/$sum/$avg/$min/$max/$multiply/date ops | NOT STARTED |  |  |  |
| R5 | Sorting & limiting: price/popularity/alpha/stock/date asc/desc; sort()+limit(); integrated with pagination | NOT STARTED |  |  |  |
| R6 | Bulk writing: bulkWrite() inserts/updates/safe deletes/import/repeatable seeding; ordered+unordered demos | NOT STARTED |  |  |  |
| R7 | Collections & documents: design, BSON types, embedded, refs, validation, decisions | NOT STARTED |  |  |  |
| R8 | Indexing: unique SKU, category, price, compound, sales indexes; explain("executionStats"); indexed vs non-indexed benchmark on isolated collection; real metrics; trade-offs documented | NOT STARTED |  |  |  |
| R9 | Cursors: hasNext/next/iteration/batchSize/toArray/efficient fetching/memory | NOT STARTED |  |  |  |
| R10 | Connecting MongoDB: official driver, env config, reuse, error handling, health checks, timeouts, graceful shutdown | NOT STARTED |  |  |  |
| R11 | Postman: importable collection, folders, example bodies, auth, env vars, success+invalid tests, assertions; safe local env + Atlas env template | NOT STARTED |  |  |  |
| R12 | REST handlers: GET/POST/PATCH/DELETE, correct status codes, validation, consistent responses | NOT STARTED |  |  |  |
| R13 | Pagination: page/pageSize/total/totalPages/prev/next/stable sort/max page size; skip/limit + cursor-based; limitations explained | NOT STARTED |  |  |  |
| R14 | Atlas deployment: cluster/user/least-privilege/IP/TLS/connection/init/env/verification; no credentials exposed | BLOCKED (external auth) |  |  | User Atlas auth/credentials required |
| R15 | Group assignment | N/A |  |  | Individual project per lecturer |
| R16 | Security: auth, bcrypt hashing, RBAC, least privilege, env vars, NoSQL injection prevention, validation, safe regex, rate limiting, size limits, secure headers, CORS, session/token mgmt, CSRF where applicable, safe errors, protected routes, audit logging, secure file handling, dependency audit, TLS for cloud | NOT STARTED |  |  |  |
| R17 | Documentation: DB/features/design/decisions/traceability/evidence | IN PROGRESS | AGENTS/HISTORY/PROGRESS/DECISIONS/README/MASTER_SPEC |  |  |
| R18 | Frontend: premium responsive Inventra UI, all required pages, light/dark, real backend data, no fake stats/non-functional buttons | NOT STARTED |  |  |  |
| R19 | Testing: DB/API/business/frontend/E2E/responsive; real results | NOT STARTED |  |  |  |
| R20 | GitHub: meaningful commits, safe pushes to designated repo | NOT STARTED |  |  | remote empty; auth may be needed |
| R21 | Isolation: never touch InventoryManagementSystem/inventorydb; DB allowlist enforced | IN PROGRESS | AGENTS.md, db guard (planned) |  |  |
| R22 | Persistent memory/session recovery files maintained | IN PROGRESS | AGENTS/HISTORY/PROGRESS/DECISIONS/CHANGELOG/DESIGN_SYSTEM/REQUIREMENTS |  |  |
