import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createSale, listSales } from "../services/sales.service.js";

export const salesRouter = Router();

const saleSchema = z.object({
  items: z.array(z.object({ productId: z.string().min(1).max(24), quantity: z.int32().positive() })).min(1).max(100),
  paymentMethod: z.enum(["cash","card","mobile_money","bank_transfer"]),
  discountPesewas: z.number().int().nonnegative().optional().default(0),
  customer: z.object({ name: z.string().min(1), phone: z.string().optional(), email: z.string().email().optional() }).nullable().optional(),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

salesRouter.get("/", requireAuth, asyncHandler(async (req, res) => {
  const result = await listSales(req.query);
  res.json({ data: result.items, pagination: result.pagination });
}));

salesRouter.post("/", requireAuth, requireRole("admin","sales_officer","inventory_manager"), validateBody(saleSchema), asyncHandler(async (req, res) => {
  const sale = await createSale(req.body, req.user!);
  res.status(201).json({ data: sale });
}));
