# MongoDB Operations Demonstration (Executable)

Script: `backend/src/scripts/demo-queries.ts`
Command: `npm run demo:queries` (runs against `inventra_db`; self-cleaning)

Purpose: demonstrate the required MongoDB operations with real executed results on the
Inventra database. All demo documents are tagged with a unique `demo-<timestamp>` tag and
removed at the end, so repeatable runs never pollute business data.

## Operations demonstrated

| Requirement | Operation shown |
|---|---|
| R1 Insert | `insertOne`, `insertMany` |
| R1 Update | `updateOne`, `updateMany`, `$set`, `$inc`, `$mul`, `$push` (via addToSet), `$pull`, `$unset` |
| R1 Replace | `replaceOne` |
| R1 Delete | `deleteOne`, `deleteMany` (demo records only) |
| R2 Find | `find`, `findOne`, projection (include/exclude), embedded/array filtering |
| R3 Operators | `$and`, `$or`, `$in`, `$nin`, `$all`, `$gte`, `$lte`, `$gt`, `$regex` (safe escaped) |
| R4 Aggregation | `$match`, `$unwind`, `$group`, `$project`, `$sort`, `$limit`, `$sum`, `$avg`, `$round` |
| R5 Sort/Limit | `sort({ pricePesewas: -1 }).limit(5)` |
| R6 Bulk write | `bulkWrite` ordered and unordered, duplicate-key tolerance on unordered |
| R9 Cursors | `batchSize(2)`, `hasNext()`, `next()`, manual iteration, `close()` |

## Observed results (2026-12-12 run)

- `insertOne` insertedId returned (ObjectId).
- `insertMany` count: 2.
- Projection returned only `name`, `sku`, `pricePesewas`.
- `updateOne` with `$inc: { stock: 2 }`: stock 10 -> 12; `$addToSet` de-duplicated tags;
  `$pull` removed a tag; `replaceOne` modifiedCount 1.
- Aggregation over `sales` (`status: completed`) returned category revenue/units/avg/orders.
- Ordered `bulkWrite`: insertedCount 1, modifiedCount 1.
- Unordered `bulkWrite`: duplicate `sku` raised `E11000` but the sibling insert still
  succeeded (`resultInserted: 1`) — demonstrates unordered continuation.
- Cursor with `batchSize(2)` iterated 5 documents across batches.
- Cleanup `deleteMany` removed 6 demo docs; leftover demo docs: 0.

No demo data remained in `inventra_db` after the run.
