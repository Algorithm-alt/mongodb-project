import { ObjectId, type Filter, type Sort } from "mongodb";
import { getDb } from "../database/mongo.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser } from "../middleware/auth.js";
import { pagination } from "../utils/pagination.js";

export interface ProductInput {
  sku: string; name: string; category: string; brand: string; description: string;
  pricePesewas: number; stock: number; reorderLevel: number;
  supplier: { name: string; location: string; contact?: string | null };
  tags?: string[]; images?: string[]; isActive?: boolean;
}

function escapeRegex(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

export async function listProducts(query: any) {
  const db = getDb();
  const {
    page = 1, limit = 10, sortBy = "createdAt", sortDir = "desc",
    search, category, brand, status, minPrice, maxPrice, inStock,
  } = query;

  const filter: Filter<any> = {};
  if (search) {
    const rx = new RegExp(escapeRegex(String(search).slice(0, 100)), "i");
    filter.$or = [{ name: rx }, { sku: rx }, { brand: rx }, { category: rx }];
  }
  if (category) filter.category = category;
  if (brand) filter.brand = brand;
  if (status === "active") filter.isActive = true;
  if (status === "inactive") filter.isActive = false;
  if (status === "out_of_stock") { filter.stock = 0; filter.isActive = true; }
  if (status === "low_stock") { filter.$expr = { $and: [{ $gt: ["$stock", 0] }, { $lte: ["$stock", "$reorderLevel"] }] }; filter.isActive = true; }
  if (status === "in_stock") { filter.stock = { $gt: 0 }; filter.isActive = true; if (filter.$expr) delete filter.$expr; }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePesewas = {};
    if (minPrice !== undefined) filter.pricePesewas.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.pricePesewas.$lte = Number(maxPrice);
  }
  if (inStock === "true") filter.stock = { ...(filter.stock as object || {}), $gt: 0 };

  const allowedSort = new Set(["name","pricePesewas","stock","createdAt","updatedAt","category","brand","sku"]);
  const sortField = allowedSort.has(String(sortBy)) ? String(sortBy) : "createdAt";
  const sort: Sort = { [sortField]: sortDir === "asc" ? 1 : -1, _id: 1 };
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    db.collection("products").find(filter).sort(sort).skip(skip).limit(safeLimit).toArray(),
    db.collection("products").countDocuments(filter),
  ]);

  return {
    items,
    pagination: pagination(safePage, safeLimit, total),
  };
}

export async function getProductById(id: string) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid product id");
  const product = await db.collection("products").findOne({ _id: new ObjectId(id) });
  if (!product) throw new AppError(404, "NOT_FOUND", "Product not found");
  return product;
}

export async function createProduct(input: ProductInput, actor: AuthUser) {
  const db = getDb();
  const now = new Date();
  const doc = {
    ...input,
    sku: input.sku.trim(),
    name: input.name.trim(),
    tags: input.tags ?? [],
    images: input.images ?? [],
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  };
  const result = await db.collection("products").insertOne(doc);
  await db.collection("activityLogs").insertOne({
    action: "product.created", actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity: { type: "product", id: String(result.insertedId), label: doc.name }, details: { sku: doc.sku }, createdAt: now,
  });
  return { _id: result.insertedId, ...doc };
}

export async function updateProduct(id: string, input: Partial<ProductInput>, actor: AuthUser) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid product id");
  const now = new Date();
  const update: any = { ...input, updatedAt: now };
  if (update.sku) update.sku = update.sku.trim();
  if (update.name) update.name = update.name.trim();
  const result = await db.collection("products").findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: update },
    { returnDocument: "after" }
  );
  if (!result) throw new AppError(404, "NOT_FOUND", "Product not found");
  await db.collection("activityLogs").insertOne({
    action: "product.updated", actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity: { type: "product", id, label: (result as any).name }, details: { fields: Object.keys(input) }, createdAt: now,
  });
  return result;
}

export async function deleteProduct(id: string, actor: AuthUser) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid product id");
  const existing = await db.collection("products").findOne({ _id: new ObjectId(id) });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Product not found");
  if (await db.collection("sales").findOne({ "items.productId": existing._id }, { projection: { _id: 1 } })) {
    throw new AppError(409, "PRODUCT_HAS_SALES", "This product has sales history. Deactivate it instead.");
  }
  await db.collection("products").deleteOne({ _id: new ObjectId(id) });
  await db.collection("activityLogs").insertOne({
    action: "product.deleted", actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity: { type: "product", id, label: (existing as any).name }, details: { sku: (existing as any).sku }, createdAt: new Date(),
  });
  return { deleted: true };
}
