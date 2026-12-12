import { getDb } from "../database/mongo.js";

const RANGE_OPTIONS = [7, 30, 90];

function inventoryEvents(limit: number) {
  return getDb().collection("activityLogs").find({
    action: { $in: ["product.created", "product.updated", "product.deleted", "inventory.adjusted", "sale.created", "seed.demo_history"] },
  }, { projection: { action: 1, "entity.label": 1, createdAt: 1 } }).sort({ createdAt: -1, _id: -1 }).limit(limit).toArray();
}

function utcDateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function addUtcDays(d: Date, n: number) {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

function startOfUtcWeek(d: Date) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const offset = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - offset);
  return x;
}

function buildRangeSeries(raw: any[], rangeStart: Date, now: Date, unit: "day" | "week") {
  const map = new Map<string, any>();
  for (const row of raw) map.set(utcDateKey(new Date(row._id)), row);

  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const out: any[] = [];
  let cursor = unit === "day"
    ? new Date(Date.UTC(rangeStart.getUTCFullYear(), rangeStart.getUTCMonth(), rangeStart.getUTCDate()))
    : startOfUtcWeek(rangeStart);
  const step = unit === "day" ? 1 : 7;

  while (cursor <= end) {
    const row = map.get(utcDateKey(cursor));
    out.push({
      date: (cursor < rangeStart ? rangeStart : cursor).toISOString(),
      revenuePesewas: row?.revenuePesewas ?? 0,
      orders: row?.orders ?? 0,
      units: row?.units ?? 0,
    });
    cursor = addUtcDays(cursor, step);
  }
  return out;
}

export async function getDashboardStats(rangeDays = 30) {
  const db = getDb();
  const days = RANGE_OPTIONS.includes(Number(rangeDays)) ? Number(rangeDays) : 30;
  const now = new Date();
  const month = (offset: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const startOfMonth = month(0);
  const startOfLastMonth = month(-1);
  const startOfToday = new Date(utcDateKey(now));
  const rangeStart = addUtcDays(startOfToday, 1 - days);
  const prevRangeStart = addUtcDays(rangeStart, -days);
  const prevRangeEnd = rangeStart;
  const trendUnit: "day" | "week" = days >= 90 ? "week" : "day";

  const [productAgg, salesAgg, monthSalesAgg, lastMonthSalesAgg, todaySalesAgg, lowStockCount, outOfStockCount, recentProducts, recentActivity, lowStockProducts, categoryDist, salesTrend, topProducts, rangeSalesAgg, prevRangeSalesAgg, salesRangeRaw] = await Promise.all([
    db.collection("products").aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, totalProducts: { $sum: 1 }, inventoryValuePesewas: { $sum: { $multiply: ["$pricePesewas", "$stock"] } }, totalUnits: { $sum: "$stock" } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed" } },
      { $group: { _id: null, totalRevenuePesewas: { $sum: "$totalPesewas" }, totalOrders: { $sum: 1 }, totalUnitsSold: { $sum: { $sum: "$items.quantity" } } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: startOfMonth, $lte: now } } },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: startOfLastMonth, $lt: startOfMonth } } },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: startOfToday, $lte: now } } },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 } } }
    ]).toArray(),
    db.collection("products").countDocuments({ isActive: true, stock: { $gt: 0 }, $expr: { $lte: ["$stock", "$reorderLevel"] } }),
    db.collection("products").countDocuments({ isActive: true, stock: 0 }),
    db.collection("products").find({}).sort({ updatedAt: -1 }).limit(5).toArray(),
    inventoryEvents(8),
    db.collection("products").find({ isActive: true, $expr: { $lte: ["$stock", "$reorderLevel"] } }).sort({ stock: 1 }).limit(5).toArray(),
    db.collection("products").aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 }, valuePesewas: { $sum: { $multiply: ["$pricePesewas", "$stock"] } } } },
      { $sort: { count: -1, _id: 1 } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: month(-5), $lte: now } } },
      { $group: {
          _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
          revenuePesewas: { $sum: "$totalPesewas" },
          units: { $sum: { $sum: "$items.quantity" } },
          orders: { $sum: 1 }
      } },
      { $sort: { "_id.y": 1, "_id.m": 1 } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed" } },
      { $unwind: "$items" },
      { $group: { _id: "$items.productId", name: { $first: "$items.name" }, sku: { $first: "$items.sku" }, category: { $first: "$items.category" }, unitsSold: { $sum: "$items.quantity" }, revenuePesewas: { $sum: "$items.lineTotalPesewas" } } },
      { $sort: { revenuePesewas: -1 } },
      { $limit: 5 }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: rangeStart, $lte: now } } },
      { $group: { _id: null, includesDemo: { $max: { $eq: ["$isDemo", true] } }, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 }, units: { $sum: { $sum: "$items.quantity" } } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: prevRangeStart, $lt: prevRangeEnd } } },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 }, units: { $sum: { $sum: "$items.quantity" } } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: rangeStart, $lte: now } } },
      { $group: {
          _id: { $dateTrunc: { date: "$createdAt", unit: trendUnit, timezone: "UTC", startOfWeek: "monday" } },
          revenuePesewas: { $sum: "$totalPesewas" },
          orders: { $sum: 1 },
          units: { $sum: { $sum: "$items.quantity" } }
      } },
      { $sort: { _id: 1 } }
    ]).toArray(),
  ]);

  const p = productAgg[0] || { totalProducts: 0, inventoryValuePesewas: 0, totalUnits: 0 };
  const s = salesAgg[0] || { totalRevenuePesewas: 0, totalOrders: 0, totalUnitsSold: 0 };
  const m = monthSalesAgg[0] || { revenuePesewas: 0, orders: 0 };
  const lm = lastMonthSalesAgg[0] || { revenuePesewas: 0, orders: 0 };
  const t = todaySalesAgg[0] || { revenuePesewas: 0, orders: 0 };
  const rs = rangeSalesAgg[0] || { revenuePesewas: 0, orders: 0, units: 0 };
  const prs = prevRangeSalesAgg[0] || { revenuePesewas: 0, orders: 0, units: 0 };
  const rangeRevenueDelta = prs.revenuePesewas > 0
    ? ((rs.revenuePesewas - prs.revenuePesewas) / prs.revenuePesewas) * 100
    : null;

  return {
    kpis: {
      totalProducts: p.totalProducts,
      inventoryValuePesewas: p.inventoryValuePesewas,
      totalRevenuePesewas: s.totalRevenuePesewas,
      lowStockCount,
      outOfStockCount,
      monthRevenuePesewas: m.revenuePesewas,
      lastMonthRevenuePesewas: lm.revenuePesewas,
      monthOrders: m.orders,
      todayOrders: t.orders,
      todayRevenuePesewas: t.revenuePesewas,
      totalUnitsSold: s.totalUnitsSold,
      averageOrderValuePesewas: s.totalOrders ? Math.round(s.totalRevenuePesewas / s.totalOrders) : 0,
      rangeRevenuePesewas: rs.revenuePesewas,
      rangeOrders: rs.orders,
      rangeUnitsSold: rs.units,
      rangePrevRevenuePesewas: prs.revenuePesewas,
      rangeRevenueDelta,
      rangeDays: days,
    },
    range: {
      days,
      includesDemo: Boolean(rs.includesDemo),
      from: rangeStart.toISOString(),
      to: now.toISOString(),
      revenuePesewas: rs.revenuePesewas,
      orders: rs.orders,
      units: rs.units,
      prevRevenuePesewas: prs.revenuePesewas,
      revenueDelta: rangeRevenueDelta,
      averageOrderValuePesewas: rs.orders ? Math.round(rs.revenuePesewas / rs.orders) : 0,
    },
    charts: { categoryDist, salesTrend, salesRange: buildRangeSeries(salesRangeRaw, rangeStart, now, trendUnit), topProducts },
    recentProducts,
    recentActivity,
    lowStockProducts,
  };
}

export async function getNotifications() {
  const db = getDb();
  const lowStockFilter = { isActive: true, $expr: { $lte: ["$stock", "$reorderLevel"] } };
  const [lowStock, lowStockCount, activity] = await Promise.all([
    db.collection("products").find(lowStockFilter, { projection: { name: 1, stock: 1, reorderLevel: 1 } }).sort({ stock: 1, name: 1 }).limit(5).toArray(),
    db.collection("products").countDocuments(lowStockFilter),
    inventoryEvents(5),
  ]);
  return {
    lowStock,
    activity,
    counts: { lowStock: lowStockCount, activity: activity.length, total: lowStockCount },
  };
}
