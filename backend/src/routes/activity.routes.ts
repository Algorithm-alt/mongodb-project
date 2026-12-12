import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { listActivity } from "../services/activity.service.js";

export const activityRouter = Router();

activityRouter.get("/", requireAuth, requireRole("admin", "inventory_manager"), asyncHandler(async (req, res) => {
  const result = await listActivity(req.query);
  res.json({ data: result.items, actions: result.actions, pagination: result.pagination });
}));
