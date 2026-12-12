import type { Db } from "mongodb";
import { assertAllowedDbName } from "../config/env.js";

export const HISTORY_BATCH = "historical-v1";
export const HISTORY_TRANSACTIONS = 300;
const prefix = `DEMO-${HISTORY_BATCH.toUpperCase()}-`;
const filter = { demoBatch: HISTORY_BATCH };
const salesFilter = { $or: [filter, { transactionId: { $regex: `^${prefix}` } }] };
const movementFilter = { $or: [filter, { saleTransactionId: { $regex: `^${prefix}` } }] };
const logFilter = { $or: [filter, { action: "seed.demo_history", "entity.id": HISTORY_BATCH }] };

export async function historyExists(db: Db) {
  assertAllowedDbName(db.databaseName);
  const found = await Promise.all([
    db.collection("sales").findOne(salesFilter),
    db.collection("stockMovements").findOne(movementFilter),
    db.collection("activityLogs").findOne(logFilter),
  ]);
  return found.some(Boolean);
}

export async function verifyHistory(db: Db) {
  assertAllowedDbName(db.databaseName);
  const [sales, movements, logs] = await Promise.all([
    db.collection("sales").find(salesFilter).toArray(),
    db.collection("stockMovements").find(movementFilter).sort({ createdAt: 1, _id: 1 }).toArray(),
    db.collection("activityLogs").find(logFilter).toArray(),
  ]);
  const errors = new Set<string>();
  function check(ok: unknown, label: string) { if (!ok) errors.add(label); }
  const ids = new Set(sales.map(s => s.transactionId));
  check(sales.length === HISTORY_TRANSACTIONS && ids.size === sales.length, "transaction count or duplicates");
  for (let i = 1; i <= HISTORY_TRANSACTIONS; i++) check(ids.has(prefix + String(i).padStart(3, "0")), "missing transaction ID");
  const log = logs[0];
  check(logs.length === 1 && log.demoBatch === HISTORY_BATCH && log.entity?.id === HISTORY_BATCH &&
    log.action === "seed.demo_history" && log.details?.transactions === sales.length && log.createdAt instanceof Date,
    "batch activity log");
  const actor = log?.actor?.userId;
  check(actor && await db.collection("users").findOne({ _id: actor }, { projection: { _id: 1 } }), "unknown actor");
  const products = new Map<string, { id: any; sold: number; balance?: number }>();
  const lines = new Map<string, { quantity: number; date: number; sku: string }>();
  let subtotal = 0, discounts = 0, revenue = 0, units = 0;
  for (const sale of sales) {
    const tx = sale.transactionId;
    check(sale.isDemo === true && sale.demoBatch === HISTORY_BATCH && sale.status === "completed" &&
      sale.createdBy?.userId?.equals(actor) && sale.createdAt >= new Date(log?.details?.from) &&
      sale.createdAt <= new Date(log?.details?.to), `metadata ${tx}`);
    check(Array.isArray(sale.items) && sale.items.length, `empty sale ${tx}`);
    let sum = 0;
    for (const item of sale.items ?? []) {
      const key = `${tx}:${item.productId}`;
      check(!lines.has(key) && item.productId?._bsontype === "ObjectId", `product reference ${key}`);
      check(Number.isSafeInteger(item.quantity) && item.quantity > 0 && Number.isSafeInteger(item.unitPricePesewas) &&
        item.unitPricePesewas >= 0 && Number.isSafeInteger(item.lineTotalPesewas) &&
        item.lineTotalPesewas === item.quantity * item.unitPricePesewas, `line total ${key}`);
      lines.set(key, { quantity: item.quantity, date: +sale.createdAt, sku: item.sku });
      const product = products.get(String(item.productId)) ?? { id: item.productId, sold: 0 };
      product.sold += item.quantity;
      products.set(String(item.productId), product);
      units += item.quantity;
      sum += item.lineTotalPesewas;
    }
    check(sum === sale.subtotalPesewas && Number.isSafeInteger(sale.discountPesewas) && sale.discountPesewas >= 0 &&
      sale.discountPesewas <= sum && sale.totalPesewas === sum - sale.discountPesewas, `transaction total ${tx}`);
    subtotal += sum;
    discounts += sale.discountPesewas;
    revenue += sale.totalPesewas;
  }
  const itemCount = lines.size;
  for (const m of movements) {
    const key = String(m.productId);
    const product = products.get(key);
    check(m.demoBatch === HISTORY_BATCH && m.createdBy?.userId?.equals(actor) && product &&
      Number.isSafeInteger(m.stockAfter) && m.stockAfter >= 0, `movement ${m._id}`);
    if (!product) continue;
    if (m.type === "adjustment") {
      check(product.balance === undefined && m.delta === product.sold && m.stockAfter >= m.delta &&
        m.createdAt < new Date(log?.details?.from), `opening ${key}`);
    } else {
      const lineKey = `${m.saleTransactionId}:${key}`;
      const line = lines.get(lineKey);
      check(m.type === "sale" && line && m.delta === -line.quantity && line.date === +m.createdAt &&
        m.sku === line.sku && product.balance !== undefined && product.balance + m.delta === m.stockAfter, `movement line ${lineKey}`);
      lines.delete(lineKey);
    }
    product.balance = m.stockAfter;
  }
  check(!lines.size && movements.length === products.size + itemCount, "missing or extra movements");
  const productIds = Array.from(products.values(), p => p.id);
  const current = await db.collection("products").find({ _id: { $in: productIds } }, { projection: { stock: 1 } }).toArray();
  check(current.length === products.size, "missing product");
  if (log?.createdAt) {
    const later = db.collection("stockMovements").find({ productId: { $in: productIds }, createdAt: { $gt: log.createdAt },
      demoBatch: { $ne: HISTORY_BATCH } }).sort({ createdAt: 1, _id: 1 });
    for await (const m of later) {
      const p = products.get(String(m.productId))!;
      check(p.balance !== undefined && p.balance + m.delta === m.stockAfter && m.stockAfter >= 0, `later balance ${m._id}`);
      p.balance = m.stockAfter;
    }
  }
  for (const p of current) check(p.stock === products.get(String(p._id))?.balance, `current balance ${p._id}`);
  const summary = { database: db.databaseName, batch: HISTORY_BATCH, sales: sales.length, uniqueTransactions: ids.size,
    referencedProducts: current.length, units, itemCount, movements: movements.length, activityLogs: logs.length,
    subtotalPesewas: subtotal, discountPesewas: discounts, revenuePesewas: revenue, errors: errors.size };
  if (errors.size) throw new Error(JSON.stringify({ ...summary, issues: [...errors].slice(0, 10) }));
  return summary;
}
