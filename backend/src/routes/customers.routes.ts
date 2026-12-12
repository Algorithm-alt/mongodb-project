import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { listCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer } from "../services/customer.service.js";

export const customersRouter = Router();

const customerSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});
const customerUpdateSchema = customerSchema.partial();

customersRouter.get("/", requireAuth, asyncHandler(async (req, res) => {
  const result = await listCustomers(req.query);
  res.json({ data: result.items, pagination: result.pagination });
}));

customersRouter.get("/:id", requireAuth, asyncHandler(async (req, res) => {
  const result = await getCustomerById(String(req.params.id));
  res.json({ data: result });
}));

customersRouter.post("/", requireAuth, requireRole("admin", "inventory_manager", "sales_officer"), validateBody(customerSchema), asyncHandler(async (req, res) => {
  const customer = await createCustomer(req.body, req.user!);
  res.status(201).json({ data: customer });
}));

customersRouter.patch("/:id", requireAuth, requireRole("admin", "inventory_manager", "sales_officer"), validateBody(customerUpdateSchema), asyncHandler(async (req, res) => {
  const customer = await updateCustomer(String(req.params.id), req.body, req.user!);
  res.json({ data: customer });
}));

customersRouter.delete("/:id", requireAuth, requireRole("admin"), asyncHandler(async (req, res) => {
  const result = await deleteCustomer(String(req.params.id), req.user!);
  res.json({ data: result });
}));
