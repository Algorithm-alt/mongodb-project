import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { inventoryReport, salesReport, productPerformance, stockMovementReport, inventoryCsv, salesCsv } from "../services/report.service.js";

export const reportsRouter = Router();

function parseRange(query: any) {
  const range: { from?: Date; to?: Date } = {};
  if (query.from) range.from = new Date(String(query.from));
  if (query.to) range.to = new Date(String(query.to));
  return range;
}

reportsRouter.get("/inventory", requireAuth, requireRole("admin", "inventory_manager"), asyncHandler(async (_req, res) => {
  res.json({ data: await inventoryReport() });
}));

reportsRouter.get("/sales", requireAuth, requireRole("admin", "inventory_manager"), asyncHandler(async (req, res) => {
  const category = req.query.category ? String(req.query.category) : undefined;
  res.json({ data: await salesReport(parseRange(req.query), category) });
}));

reportsRouter.get("/product-performance", requireAuth, requireRole("admin", "inventory_manager"), asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 50;
  res.json({ data: await productPerformance(limit) });
}));

reportsRouter.get("/stock-movements", requireAuth, requireRole("admin", "inventory_manager"), asyncHandler(async (req, res) => {
  const type = req.query.type ? String(req.query.type) : undefined;
  res.json({ data: await stockMovementReport(parseRange(req.query), type) });
}));

reportsRouter.get("/export", requireAuth, requireRole("admin", "inventory_manager"), asyncHandler(async (req, res) => {
  const type = String(req.query.type || "inventory");
  if (type === "sales") {
    const csv = await salesCsv(parseRange(req.query));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="inventra-sales-${Date.now()}.csv"`);
    return res.send(csv);
  }
  if (type === "inventory") {
    const csv = await inventoryCsv();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="inventra-inventory-${Date.now()}.csv"`);
    return res.send(csv);
  }
  return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Unknown export type" } });
}));
