import { getDb } from "../database/mongo.js";

export interface DateRange { from?: Date; to?: Date; }

function dateMatch(range: DateRange) {
  const createdAt: any = {};
  if (range.from) createdAt.$gte = range.from;
  if (range.to) createdAt.$lte = range.to;
  return Object.keys(createdAt).length ? { createdAt } : {};
}

function ghs(pesewas: number) { return (Number(pesewas || 0) / 100).toFixed(2); }
function csvCell(value: unknown) {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function inventoryReport() {
  const db = getDb();
  const [summaryAgg, byCategory, lowStockProducts] = await Promise.all([
    db.collection("products").aggregate([
      { $match: { isActive: true } },
      { $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: "$stock" },
          inventoryValuePesewas: { $sum: { $multiply: ["$pricePesewas", "$stock"] } },
          averagePricePesewas: { $avg: "$pricePesewas" },
          outOfStock: { $sum: { $cond: [{ $eq: ["$stock", 0] }, 1, 0] } },
          lowStock: { $sum: { $cond: [{ $and: [{ $gt: ["$stock", 0] }, { $lte: ["$stock", "$reorderLevel"] }] }, 1, 0] } },
      } },
    ]).toArray(),
    db.collection("products").aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 }, units: { $sum: "$stock" }, valuePesewas: { $sum: { $multiply: ["$pricePesewas", "$stock"] } } } },
      { $project: { category: "$_id", _id: 0, count: 1, units: 1, valuePesewas: 1 } },
      { $sort: { valuePesewas: -1 } },
    ]).toArray(),
    db.collection("products").find({ isActive: true, $expr: { $lte: ["$stock", "$reorderLevel"] } }).sort({ stock: 1 }).limit(100).toArray(),
  ]);
  const summary = summaryAgg[0] || { totalProducts: 0, totalUnits: 0, inventoryValuePesewas: 0, averagePricePesewas: 0, outOfStock: 0, lowStock: 0 };
  return { summary, byCategory, lowStockProducts };
}

export async function salesReport(range: DateRange, category?: string) {
  const db = getDb();
  const baseMatch: any = { status: "completed", ...dateMatch(range) };
  const categoryMatch = category ? { "items.category": category } : {};

  const [summaryAgg, byCategory, daily, monthly, topProducts] = await Promise.all([
    db.collection("sales").aggregate([
      { $match: baseMatch },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, discountPesewas: { $sum: "$discountPesewas" }, orders: { $sum: 1 }, units: { $sum: { $sum: "$items.quantity" } } } },
      { $project: { _id: 0, revenuePesewas: 1, discountPesewas: 1, orders: 1, units: 1, averageOrderValuePesewas: { $round: [{ $cond: [{ $eq: ["$orders", 0] }, 0, { $divide: ["$revenuePesewas", "$orders"] }] }, 0] } } },
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: baseMatch },
      { $unwind: "$items" },
      ...(category ? [{ $match: categoryMatch }] : []),
      { $group: { _id: "$items.category", revenuePesewas: { $sum: "$items.lineTotalPesewas" }, units: { $sum: "$items.quantity" }, orders: { $sum: 1 } } },
      { $project: { category: "$_id", _id: 0, revenuePesewas: 1, units: 1, orders: 1 } },
      { $sort: { revenuePesewas: -1 } },
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: baseMatch },
      { $group: {
          _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" }, d: { $dayOfMonth: "$createdAt" } },
          revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 },
      } },
      { $sort: { "_id.y": 1, "_id.m": 1, "_id.d": 1 } },
      { $limit: 90 },
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: baseMatch },
      { $group: {
          _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
          revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 },
      } },
      { $sort: { "_id.y": 1, "_id.m": 1 } },
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: baseMatch },
      { $unwind: "$items" },
      ...(category ? [{ $match: categoryMatch }] : []),
      { $group: { _id: "$items.productId", name: { $first: "$items.name" }, sku: { $first: "$items.sku" }, category: { $first: "$items.category" }, unitsSold: { $sum: "$items.quantity" }, revenuePesewas: { $sum: "$items.lineTotalPesewas" } } },
      { $sort: { revenuePesewas: -1 } },
      { $limit: 10 },
    ]).toArray(),
  ]);

  const summary = summaryAgg[0] || { revenuePesewas: 0, discountPesewas: 0, orders: 0, units: 0, averageOrderValuePesewas: 0 };
  return { summary, byCategory, daily, monthly, topProducts };
}

export async function productPerformance(limit = 50) {
  const db = getDb();
  return db.collection("products").aggregate([
    { $match: { isActive: true } },
    { $lookup: {
        from: "sales",
        let: { pid: "$_id" },
        pipeline: [
          { $match: { $expr: { $and: [{ $eq: ["$status", "completed"] }, { $in: ["$$pid", "$items.productId"] }] } } },
          { $unwind: "$items" },
          { $match: { $expr: { $eq: ["$items.productId", "$$pid"] } } },
          { $group: { _id: null, unitsSold: { $sum: "$items.quantity" }, revenuePesewas: { $sum: "$items.lineTotalPesewas" } } },
        ],
        as: "salesAgg",
    } },
    { $addFields: {
        unitsSold: { $ifNull: [{ $first: "$salesAgg.unitsSold" }, 0] },
        revenuePesewas: { $ifNull: [{ $first: "$salesAgg.revenuePesewas" }, 0] },
    } },
    { $project: { salesAgg: 0, description: 0 } },
    { $sort: { revenuePesewas: -1 } },
    { $limit: Math.min(Math.max(limit, 1), 200) },
  ]).toArray();
}

export async function stockMovementReport(range: DateRange, type?: string) {
  const db = getDb();
  const match: any = { ...dateMatch(range) };
  if (type) match.type = type;
  const [byType, totalAgg, recent] = await Promise.all([
    db.collection("stockMovements").aggregate([
      { $match: match },
      { $group: { _id: "$type", movements: { $sum: 1 }, netDelta: { $sum: "$delta" } } },
      { $project: { type: "$_id", _id: 0, movements: 1, netDelta: 1 } },
      { $sort: { movements: -1 } },
    ]).toArray(),
    db.collection("stockMovements").aggregate([
      { $match: match },
      { $group: { _id: null, movements: { $sum: 1 }, added: { $sum: { $cond: [{ $gt: ["$delta", 0] }, "$delta", 0] } }, removed: { $sum: { $cond: [{ $lt: ["$delta", 0] }, { $abs: "$delta" }, 0] } } } },
    ]).toArray(),
    db.collection("stockMovements").find(match).sort({ createdAt: -1 }).limit(100).toArray(),
  ]);
  return { summary: totalAgg[0] || { movements: 0, added: 0, removed: 0 }, byType, recent };
}

export async function inventoryCsv() {
  const db = getDb();
  const products = await db.collection("products").find({}).sort({ category: 1, name: 1 }).toArray();
  const lines = ["SKU,Name,Category,Brand,Price GHS,Stock,Reorder Level,Status,Stock Value GHS"];
  for (const p of products as any[]) {
    const status = !p.isActive ? "Inactive" : p.stock === 0 ? "Out of Stock" : p.stock <= p.reorderLevel ? "Low Stock" : "In Stock";
    lines.push([p.sku, p.name, p.category, p.brand, ghs(p.pricePesewas), p.stock, p.reorderLevel, status, ghs(p.pricePesewas * p.stock)].map(csvCell).join(","));
  }
  return lines.join("\n");
}

export async function salesCsv(range: DateRange) {
  const db = getDb();
  const sales = await db.collection("sales").find({ status: { $in: ["completed", "refunded", "cancelled", "pending"] }, ...dateMatch(range) }).sort({ createdAt: -1 }).limit(5000).toArray();
  const lines = ["Transaction ID,Date,Customer,Items,Subtotal GHS,Discount GHS,Total GHS,Payment Method,Status"];
  for (const s of sales as any[]) {
    const items = (s.items || []).map((i: any) => `${i.quantity}x ${i.name}`).join("; ");
    lines.push([s.transactionId, new Date(s.createdAt).toISOString(), s.customer?.name || "Walk-in", items, ghs(s.subtotalPesewas), ghs(s.discountPesewas), ghs(s.totalPesewas), s.paymentMethod, s.status].map(csvCell).join(","));
  }
  return lines.join("\n");
}
