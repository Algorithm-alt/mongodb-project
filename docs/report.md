# Inventra: A MongoDB-Based Inventory Management System

Individual Advanced Database project · University of Mines and Technology, Ghana

## Problem and objectives

A fictional electronics retailer needs to answer three different questions: what is available, what was sold and what changed? Recalculating receipts from current catalog prices would distort historical revenue. Checking stock in the browser alone would allow two cashiers to sell the last unit. Inventra keeps a current inventory document, a historical sale snapshot and a movement ledger with different responsibilities.

## Architecture and model

React routes and TanStack Query request `/api/v1` resources from Express. Middleware authenticates the bearer, checks the current account and role, and validates inputs. Services use a shared native MongoClient and an explicitly selected database. Vite proxies local traffic. The browser stores preferences and bearer state; business records remain in MongoDB.

| Collection | Structure and reason |
|---|---|
| products | ObjectId, unique SKU, price, stock and reorder integers, active boolean, supplier subdocument, tag/image arrays, created/updated BSON dates. Embedding avoids a join for the catalog. |
| sales | Unique transaction ID, immutable product ObjectId references plus item snapshots, quantities, original unit/line prices, discount, customer snapshot, payment, creator and time. Price changes do not rewrite receipts. |
| stockMovements | Product reference, signed delta, resulting balance, reason, time, creator and optional sale transaction. A separate collection avoids unbounded product arrays. |
| users, customers | Unique user email, bcrypt hash, role, status and token version; customers have contact fields. Contact-based receipt matching can miss changed addresses and is not a foreign key. |
| activityLogs, settings, sessions | Actor/action/entity/time for operational history; single business settings document; sessions reserved, bearer authentication currently stateless apart from the account version check. |

`database/init.ts` (under `backend/src`) creates product and sale validators and named indexes. Validation is also required at the API boundary because validators alone do not enforce all cross-document constraints. Currency uses integer pesewas: quantity × original unit price gives a line amount, lines sum to subtotal, then subtract the discount once. Stock valuation instead multiplies **current** price by available quantity for active products. Gross category and product totals use line amounts before order-level discounts. The dashboard measures completed net sales. Rolling ranges use UTC calendar days, Monday weeks for 90 days, and zero-filled missing periods. Comparisons are omitted if the prior denominator is zero.

## API and consistency

Use `POST /api/v1/auth/login` with email/password then `Authorization: Bearer <token>`. Results use `data` and optional `pagination`; errors use `error.code` and `error.message`. Health is public. Typical responses: 201 creation, 200 retrieval/update, 400 invalid input, 401 authentication, 403 role restriction, 404 missing record, 409 uniqueness/business conflict, 503 transaction support required.

- `GET /products` supports `search`, `category`, `brand`, `minPrice`/`maxPrice` in pesewas, `status`, `sortBy`, `sortDir`, `page`, `limit`. Admins/managers create and patch. Admin-only deletion rejects sold products; use `isActive:false` to retire them. Quantity changes use `POST /inventory/adjust` with a reason; history is under `/inventory/movements`.
- `GET /sales` filters by transaction, product, customer, status and dates. Admins, managers and sales officers record sales. The server looks up prices and uses a conditional decrement (`stock >= quantity`) per product. The actor/key partial unique index protects repeat processing. Use a fresh key per checkout and reuse it for an identical retry. Multi-document transactions include sale, deductions, movements and log. Local fallback can compensate ordinary failures, but is not crash-safe. Standalone inventory adjustments and subsequent audit inserts also lack a multi-document guarantee.
- `GET /analytics/dashboard?range=7|30|90` and `/analytics/notifications` expose operational summaries. Only admins/managers read full `/activity-logs` and `/reports` including CSV export. `/users` is admin-only. `/customers` supports search and purchase history. `/settings` serves business preferences, profile and password operations. See the [Postman collection](../postman/Inventra.postman_collection.json) for request bodies.

Offset pagination provides page size, total, pages and numeric `prev`/`next` or null. Large skips scan preceding entries; intervening writes can move rows. For activity, obtain `pagination.nextCursor` from a first request with `limit=20`; repeat the same filters with `cursor=<value>` and omit `page`. Each subsequent window uses descending `(createdAt, _id)` and a strict boundary plus one lookahead row. Stop on null. The timestamp tie-breaker prevents repeated entries; the total count and distinct actions still have a cost. `db:init` provisions the supporting compound index. Batch cursor iteration bounds application memory; `toArray()` is appropriate for small bounded results.

## Evaluation and conclusion

[Executable queries](database/mongodb-demos.md) cover CRUD, embedded and array retrieval, operators, sorting, bulk writes and cursor iteration. The [index comparison](database/index-benchmark.md) returned the same 428 results with 428 instead of 5,000 documents examined. This improvement trades storage and write maintenance for selective reads; timings depend on cache and load. [Verification](testing/results.md) links real browser, DB and API checks. A single remaining unit was purchased only once under concurrent requests. Historical balances reconciled without reseeding.

The implementation demonstrates document modeling and guarded inventory updates in the fictional scenario. Live cloud evidence requires [Atlas access](deployment/atlas.md). The implemented UI uses local CSS components; not every optional visual reference or per-page export is present. Reports centralize exports. Image links replace file upload. Full operational deployment should use transactions, HTTPS, managed secrets, tested restore procedures and a reviewed token-storage strategy. See [Part Two](security/part-two.md) and the [matrix](../REQUIREMENTS.md).

References: MongoDB [data modeling](https://www.mongodb.com/docs/manual/data-modeling/), [atomicity and transactions](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/), [cursor skip and range queries](https://www.mongodb.com/docs/manual/reference/method/cursor.skip/), [execution statistics](https://www.mongodb.com/docs/manual/reference/explain-results/).
