import { ObjectId } from "mongodb";
import { getDb } from "../database/mongo.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser } from "../middleware/auth.js";

export async function adjustStock(input: { productId: string; delta: number; reason: string; type: "restock"|"adjustment"|"sale"|"return" }, actor: AuthUser) {
  const db = getDb();
  if (!ObjectId.isValid(input.productId)) throw new AppError(400, "INVALID_ID", "Invalid product id");
  const pid = new ObjectId(input.productId);
  // atomic guard: prevent negative stock
  const filter: any = { _id: pid };
  if (input.delta < 0) filter.stock = { $gte: Math.abs(input.delta) };
  const result = await db.collection("products").findOneAndUpdate(
    filter,
    { $inc: { stock: input.delta }, $set: { updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!result) {
    const exists = await db.collection("products").findOne({ _id: pid }, { projection: { stock: 1 } });
    if (!exists) throw new AppError(404, "NOT_FOUND", "Product not found");
    throw new AppError(409, "INSUFFICIENT_STOCK", "Stock adjustment would result in negative stock");
  }
  const movement = {
    productId: pid,
    sku: (result as any).sku,
    name: (result as any).name,
    type: input.type,
    delta: input.delta,
    stockAfter: (result as any).stock,
    reason: input.reason,
    createdBy: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    createdAt: new Date(),
  };
  await db.collection("stockMovements").insertOne(movement);
  await db.collection("activityLogs").insertOne({
    action: "inventory.adjusted",
    actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity: { type: "product", id: input.productId, label: (result as any).name },
    details: { delta: input.delta, reason: input.reason, stockAfter: (result as any).stock },
    createdAt: new Date(),
  });
  return { product: result, movement };
}

export async function listStockMovements(productId?: string, limit = 50) {
  const db = getDb();
  const filter: any = {};
  if (productId) {
    if (!ObjectId.isValid(productId)) throw new AppError(400, "INVALID_ID", "Invalid product id");
    filter.productId = new ObjectId(productId);
  }
  return db.collection("stockMovements").find(filter).sort({ createdAt: -1 }).limit(Math.min(limit, 200)).toArray();
}
