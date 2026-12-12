import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { login, getMe } from "../services/auth.service.js";
import { requireAuth } from "../middleware/auth.js";
import { ipLimit, hour, minute } from '../services/auth-limits.js';
import { issueCode, verifyCode, resetPassword } from '../services/recovery.service.js';
import { newPassword } from '../services/password.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().max(254).email(),
  password: z.string().max(512),
});

const requestSchema = z.object({email:z.string().trim().max(254).email().toLowerCase()});
const challenge = requestSchema.extend({challengeId:z.uuid()});
const verifySchema = challenge.extend({code:z.string().regex(/^\d{6}$/)});
const resetSchema = challenge.extend({resetToken:z.string().regex(/^[A-Za-z0-9_-]{43}$/), newPassword, confirmPassword:z.string().max(512)})
  .refine(v=>v.newPassword === v.confirmPassword, {message:'Passwords must match',path:['confirmPassword']});

authRouter.post(['/forgot-password','/resend-reset-code'], ipLimit('recovery.issue',20,hour), validateBody(requestSchema), asyncHandler(async (req,res) => {
  res.status(202).json({data:await issueCode(req.body.email,req.app.locals.mailer)});
}));
authRouter.post('/verify-reset-code', ipLimit('recovery.verify',60,hour), validateBody(verifySchema), asyncHandler(async (req,res) => {
  const { email, challengeId, code } = req.body;
  res.json({data:await verifyCode(email,challengeId,code)});
}));
authRouter.post('/reset-password', ipLimit('recovery.complete',30,15*minute), validateBody(resetSchema), asyncHandler(async (req,res) => {
  const {email,challengeId,resetToken,newPassword} = req.body;
  res.json({data:await resetPassword(email,challengeId,resetToken,newPassword,req.app.locals.mailer)});
}));

authRouter.post("/login", validateBody(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const result = await login(email, password, ip);
  res.json({ data: result });
}));

authRouter.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await getMe(req.user!.userId);
  res.json({ data: user });
}));

authRouter.post("/logout", requireAuth, asyncHandler(async (_req, res) => {
  res.json({ data: { ok: true } });
}));
