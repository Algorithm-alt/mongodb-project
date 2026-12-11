import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { adjustStock, listStockMovements } from "../services/inventory.service.js";

export const inventoryRouter = Router();

const adjustSchema = z.object({
  productId: z.string().min(1),
  delta: z.number().int().refine(v => v !== 0, "delta must not be 0"),
  reason: z.string().min(1).max(500),
  type: z.enum(["restock","adjustment","sale","return"]).default("adjustment"),
});

inventoryRouter.post("/adjust", requireAuth, requireRole("admin","inventory_manager"), validateBody(adjustSchema), asyncHandler(async (req, res) => {
  const result = await adjustStock(req.body, req.user!);
  res.status(201).json({ data: result });
}));

inventoryRouter.get("/movements", requireAuth, asyncHandler(async (req, res) => {
  const productId = req.query.productId ? String(req.query.productId) : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const items = await listStockMovements(productId, limit);
  res.json({ data: items });
}));
