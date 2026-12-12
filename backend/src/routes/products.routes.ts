import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { listProducts, getProductById, createProduct, updateProduct, deleteProduct } from "../services/product.service.js";

export const productsRouter = Router();

const supplierSchema = z.object({
  name: z.string().min(1),
  location: z.string().min(1),
  contact: z.string().optional().nullable(),
});

const productSchema = z.object({
  sku: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(200),
  category: z.string().min(1).max(100),
  brand: z.string().min(1).max(100),
  description: z.string().max(2000).default(""),
  pricePesewas: z.int32().nonnegative(),
  stock: z.int32().nonnegative(),
  reorderLevel: z.int32().nonnegative().default(5),
  supplier: supplierSchema,
  tags: z.array(z.string().min(1).max(100)).max(50).default([]),
  images: z.array(z.string().max(2048).regex(/^(?:https?:\/\/|\/(?![\/\\]))/i)).max(10).default([]),
  isActive: z.boolean().default(true),
});

const productUpdateSchema = productSchema.omit({ stock: true }).extend({
  description: productSchema.shape.description.removeDefault(),
  reorderLevel: productSchema.shape.reorderLevel.removeDefault(),
  tags: productSchema.shape.tags.removeDefault(),
  images: productSchema.shape.images.removeDefault(),
  isActive: productSchema.shape.isActive.removeDefault(),
}).partial().strict().refine(value => Object.keys(value).length > 0, "Provide product fields; adjust stock through Inventory");

productsRouter.get("/", requireAuth, asyncHandler(async (req, res) => {
  const result = await listProducts(req.query);
  res.json({ data: result.items, pagination: result.pagination });
}));

productsRouter.get("/:id", requireAuth, asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const product = await getProductById(id);
  res.json({ data: product });
}));

productsRouter.post("/", requireAuth, requireRole("admin","inventory_manager"), validateBody(productSchema), asyncHandler(async (req, res) => {
  const product = await createProduct(req.body, req.user!);
  res.status(201).json({ data: product });
}));

productsRouter.patch("/:id", requireAuth, requireRole("admin","inventory_manager"), validateBody(productUpdateSchema), asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const product = await updateProduct(id, req.body, req.user!);
  res.json({ data: product });
}));

productsRouter.delete("/:id", requireAuth, requireRole("admin"), asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const result = await deleteProduct(id, req.user!);
  res.json({ data: result });
}));
