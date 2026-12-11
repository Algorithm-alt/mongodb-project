import { getDb } from "../database/mongo.js";

export async function getDashboardStats() {
  const db = getDb();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [productAgg, salesAgg, monthSalesAgg, lastMonthSalesAgg, todaySalesAgg, lowStockCount, outOfStockCount, recentProducts, recentActivity, lowStockProducts, categoryDist, salesTrend, topProducts] = await Promise.all([
    db.collection("products").aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, totalProducts: { $sum: 1 }, inventoryValuePesewas: { $sum: { $multiply: ["$pricePesewas", "$stock"] } }, totalUnits: { $sum: "$stock" } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed" } },
      { $group: { _id: null, totalRevenuePesewas: { $sum: "$totalPesewas" }, totalOrders: { $sum: 1 }, totalUnitsSold: { $sum: { $sum: "$items.quantity" } } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: startOfLastMonth, $lt: startOfMonth } } },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 } } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: startOfToday } } },
      { $group: { _id: null, revenuePesewas: { $sum: "$totalPesewas" }, orders: { $sum: 1 } } }
    ]).toArray(),
    db.collection("products").countDocuments({ isActive: true, stock: { $gt: 0 }, $expr: { $lte: ["$stock", "$reorderLevel"] } }),
    db.collection("products").countDocuments({ isActive: true, stock: 0 }),
    db.collection("products").find({}).sort({ updatedAt: -1 }).limit(5).toArray(),
    db.collection("activityLogs").find({}).sort({ createdAt: -1 }).limit(8).toArray(),
    db.collection("products").find({ isActive: true, $expr: { $lte: ["$stock", "$reorderLevel"] } }).sort({ stock: 1 }).limit(5).toArray(),
    db.collection("products").aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 }, valuePesewas: { $sum: { $multiply: ["$pricePesewas", "$stock"] } } } },
      { $sort: { count: -1 } }
    ]).toArray(),
    db.collection("sales").aggregate([
      { $match: { status: "completed", createdAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) } } },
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
  ]);

  const p = productAgg[0] || { totalProducts: 0, inventoryValuePesewas: 0, totalUnits: 0 };
  const s = salesAgg[0] || { totalRevenuePesewas: 0, totalOrders: 0, totalUnitsSold: 0 };
  const m = monthSalesAgg[0] || { revenuePesewas: 0, orders: 0 };
  const lm = lastMonthSalesAgg[0] || { revenuePesewas: 0, orders: 0 };
  const t = todaySalesAgg[0] || { revenuePesewas: 0, orders: 0 };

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
    },
    charts: { categoryDist, salesTrend, topProducts },
    recentProducts,
    recentActivity,
    lowStockProducts,
  };
}
