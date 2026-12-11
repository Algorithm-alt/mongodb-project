import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { getDashboardStats } from "../services/analytics.service.js";

export const analyticsRouter = Router();

analyticsRouter.get("/dashboard", requireAuth, asyncHandler(async (_req, res) => {
  const data = await getDashboardStats();
  res.json({ data });
}));
