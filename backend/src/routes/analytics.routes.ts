import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError } from "../middleware/error.js";
import { getDashboardStats, getNotifications } from "../services/analytics.service.js";

export const analyticsRouter = Router();

analyticsRouter.get("/dashboard", requireAuth, asyncHandler(async (req, res) => {
  const range = req.query.range ?? "30";
  if (typeof range !== "string" || !["7", "30", "90"].includes(range)) throw new AppError(400, "INVALID_RANGE", "Choose 7, 30 or 90 days");
  const data = await getDashboardStats(Number(range));
  res.json({ data });
}));

analyticsRouter.get("/notifications", requireAuth, asyncHandler(async (_req, res) => {
  const data = await getNotifications();
  res.json({ data });
}));
