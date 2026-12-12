import { Router } from "express";
import { z } from "zod";
import { newPassword as passwordPolicy } from '../services/password.js';
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getSettings, updateSettings, updateProfile, changePassword } from "../services/settings.service.js";

export const settingsRouter = Router();

const settingsSchema = z.object({
  companyName: z.string().min(1).max(120).optional(),
  currency: z.literal("GHS").optional(),
  defaultReorderLevel: z.number().int().nonnegative().max(10000).optional(),
  supportEmail: z.string().email().optional(),
  theme: z.enum(["light", "dark"]).optional(),
});

const profileSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
}).refine((v) => v.name !== undefined || v.email !== undefined, { message: "Provide name or email" });

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(512),
  newPassword: passwordPolicy,
});

settingsRouter.get("/", requireAuth, asyncHandler(async (_req, res) => {
  res.json({ data: await getSettings() });
}));

settingsRouter.patch("/", requireAuth, requireRole("admin"), validateBody(settingsSchema), asyncHandler(async (req, res) => {
  res.json({ data: await updateSettings(req.body, req.user!) });
}));

settingsRouter.patch("/profile", requireAuth, validateBody(profileSchema), asyncHandler(async (req, res) => {
  res.json({ data: await updateProfile(req.user!, req.body) });
}));

settingsRouter.post("/password", requireAuth, validateBody(passwordSchema), asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  res.json({ data: await changePassword(req.user!, currentPassword, newPassword) });
}));
