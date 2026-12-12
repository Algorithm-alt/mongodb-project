# Indexing Benchmark — `explain("executionStats")` Evidence

Script: `backend/src/scripts/benchmark-indexes.ts`
Command: `npm run benchmark:indexes`
Target: isolated database `inventra_benchmark_db`, collection `benchmark_products`
(5000 generated documents). The collection is dropped before and after the run so the
benchmark is reproducible and never touches application data.

## Benchmark query

```js
filter = { category: "Laptops", isActive: true, pricePesewas: { $gte: 1000, $lte: 400000 } }
sort   = { pricePesewas: 1 }
```

## Index created

```js
db.benchmark_products.createIndex(
  { category: 1, isActive: 1, pricePesewas: 1 },
  { name: "bench_cat_active_price" }
)
// plus unique { sku: 1 } and { name: 1 }
```

## Actual results (2026-12-12 run, 5000 docs)

| Metric | Before index | After index |
|---|---|---|
| Documents returned | 428 | 428 |
| Documents examined | 5000 | 428 |
| Keys examined | 0 | 428 |
| Execution time | 18 ms | 5 ms |
| Winning plan | `SORT` -> `COLLSCAN` | `FETCH` -> `IXSCAN (bench_cat_active_price)` |

- **Documents-examined reduction: 91.4%**
- The winning plan changed from a full `COLLSCAN` plus blocking `SORT` to an `IXSCAN`
  on the compound index with the sort satisfied by the index (no `SORT` stage).
- Same result count (428) before/after confirms the index returned correct data.
- Unique `sku` lookup used `EXPRESS_IXSCAN (bench_sku_unique)` examining exactly 1 key/doc.

## Trade-offs (documented)

- Indexes consume additional storage and slow down writes (each insert/update maintains
  the index).
- The compound index is justified because products are frequently filtered by
  category + active status and sorted by price.
- Timings vary by machine and load; the measured documents/keys examined and winning plan
  are the authoritative, machine-independent indicators of index effectiveness.
