import { Router } from "express";
import { z } from "zod";
import { newPassword } from '../services/password.js';
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { listUsers, createUser, updateUser, deleteUser } from "../services/user.service.js";

export const usersRouter = Router();

const roleSchema = z.enum(["admin", "inventory_manager", "sales_officer", "viewer"]);

const createUserSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: newPassword,
  role: roleSchema.default("viewer"),
  isActive: z.boolean().optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
  password: newPassword.optional(),
  role: roleSchema.optional(),
  isActive: z.boolean().optional(),
});

usersRouter.use(requireAuth, requireRole("admin"));

usersRouter.get("/", asyncHandler(async (req, res) => {
  const result = await listUsers(req.query);
  res.json({ data: result.items, pagination: result.pagination });
}));

usersRouter.post("/", validateBody(createUserSchema), asyncHandler(async (req, res) => {
  const user = await createUser(req.body, req.user!);
  res.status(201).json({ data: user });
}));

usersRouter.patch("/:id", validateBody(updateUserSchema), asyncHandler(async (req, res) => {
  const user = await updateUser(String(req.params.id), req.body, req.user!);
  res.json({ data: user });
}));

usersRouter.delete("/:id", asyncHandler(async (req, res) => {
  const result = await deleteUser(String(req.params.id), req.user!);
  res.json({ data: result });
}));
