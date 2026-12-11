import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { login, getMe } from "../services/auth.service.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

authRouter.post("/login", validateBody(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  const result = await login(email, password);
  res.json({ data: result });
}));

authRouter.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await getMe(req.user!.userId);
  res.json({ data: user });
}));

authRouter.post("/logout", requireAuth, asyncHandler(async (_req, res) => {
  res.json({ data: { ok: true } });
}));
