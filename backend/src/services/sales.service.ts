import { ObjectId } from "mongodb";
import { getDb, getClient } from "../database/mongo.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser } from "../middleware/auth.js";
import { pagination } from "../utils/pagination.js";
import { config } from "../config/env.js";

function makeTxId() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const day = String(d.getDate()).padStart(2,"0");
  const rand = Math.random().toString(36).slice(2,8).toUpperCase();
  return `INV-${y}${m}${day}-${rand}`;
}

export interface SaleInputItem { productId: string; quantity: number; }
export interface SaleInput {
  items: SaleInputItem[];
  paymentMethod: "cash"|"card"|"mobile_money"|"bank_transfer";
  discountPesewas?: number;
  customer?: { name: string; phone?: string; email?: string } | null;
  notes?: string;
  idempotencyKey?: string;
}

async function supportsTransactions() {
  const db = getDb();
  try {
    const hello: any = await db.command({ hello: 1 });
    return !!hello.setName || hello.msg === "isdbgrid";
  } catch {
    return false;
  }
}

function isDuplicateKey(err: unknown) {
  return !!err && typeof err === "object" && (err as any).code === 11000;
}

export async function createSale(input: SaleInput, actor: AuthUser) {
  const db = getDb();
  if (!input.items.length) throw new AppError(400, "VALIDATION_ERROR", "Sale must contain at least one item");
  const discountPesewas = Math.max(0, input.discountPesewas ?? 0);
  const idempotencyKey = input.idempotencyKey?.trim() || undefined;

  if (idempotencyKey) {
    const existing = await db.collection("sales").findOne({ idempotencyKey, "createdBy.userId": new ObjectId(actor.userId) });
    if (existing) return existing;
  }

  const productIds = input.items.map(i => {
    if (!ObjectId.isValid(i.productId)) throw new AppError(400, "INVALID_ID", `Invalid product id: ${i.productId}`);
    if (!Number.isInteger(i.quantity) || i.quantity <= 0) throw new AppError(400, "VALIDATION_ERROR", "Quantity must be a positive integer");
    return new ObjectId(i.productId);
  });
  const products = await db.collection("products").find({ _id: { $in: productIds } }).toArray();
  const map = new Map(products.map(p => [String(p._id), p]));
  for (const item of input.items) {
    const p: any = map.get(item.productId);
    if (!p) throw new AppError(404, "NOT_FOUND", `Product not found: ${item.productId}`);
    if (!p.isActive) throw new AppError(409, "INACTIVE_PRODUCT", `Product is inactive: ${p.name}`);
  }

  const saleItems = input.items.map(item => {
    const p: any = map.get(item.productId);
    return {
      productId: p._id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      unitPricePesewas: p.pricePesewas,
      quantity: item.quantity,
      lineTotalPesewas: p.pricePesewas * item.quantity,
    };
  });
  const subtotalPesewas = saleItems.reduce((s, i) => s + i.lineTotalPesewas, 0);
  if (!Number.isSafeInteger(subtotalPesewas) || subtotalPesewas > 2147483647) throw new AppError(400, "VALIDATION_ERROR", "Sale exceeds the supported total");
  if (discountPesewas > subtotalPesewas) throw new AppError(400, "VALIDATION_ERROR", "Discount cannot exceed subtotal");
  const totalPesewas = subtotalPesewas - discountPesewas;
  const now = new Date();
  const saleDoc: any = {
    transactionId: makeTxId(),
    idempotencyKey: idempotencyKey ?? null,
    items: saleItems,
    subtotalPesewas,
    discountPesewas,
    totalPesewas,
    paymentMethod: input.paymentMethod,
    status: "completed" as const,
    customer: input.customer ?? null,
    notes: input.notes ?? "",
    createdBy: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    createdAt: now,
  };

  const canTx = await supportsTransactions();
  const allowUnsafeStandalone = config.nodeEnv !== "production" && /^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(config.mongoUri) && process.env.ALLOW_UNSAFE_STANDALONE_SALES === "true";

  const deductAndInsert = async (session?: any) => {
    for (const item of saleItems) {
      const res = await db.collection("products").findOneAndUpdate(
        { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity }, $set: { updatedAt: now } },
        { returnDocument: "after", session }
      );
      if (!res) throw new AppError(409, "INSUFFICIENT_STOCK", `Insufficient stock for ${item.name} (${item.sku})`);
      await db.collection("stockMovements").insertOne({
        productId: item.productId, sku: item.sku, name: item.name,
        type: "sale", delta: -item.quantity, stockAfter: (res as any).stock,
        reason: `Sale ${saleDoc.transactionId}`,
        saleTransactionId: saleDoc.transactionId,
        createdBy: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
        createdAt: now,
      }, { session });
    }
      const inserted = await db.collection("sales").insertOne(saleDoc, { session });
      await db.collection("activityLogs").insertOne({
        action: "sale.created",
        actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
        entity: { type: "sale", id: String(inserted.insertedId), label: saleDoc.transactionId },
        details: { totalPesewas, itemCount: saleItems.length, transactionMode: session ? "mongodb_transaction" : "standalone_compensating_fallback" },
        createdAt: now,
      }, { session });
      return { _id: inserted.insertedId, ...saleDoc, transactionMode: session ? "mongodb_transaction" : "standalone_compensating_fallback" };
  };

  if (canTx) {
    const session = getClient().startSession();
    try {
      let result: any;
      await session.withTransaction(async () => { result = await deductAndInsert(session); });
      return result;
    } catch (err) {
      if (isDuplicateKey(err) && idempotencyKey) {
        const existing = await db.collection("sales").findOne({ idempotencyKey, "createdBy.userId": new ObjectId(actor.userId) });
        if (existing) return existing;
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }

  if (!allowUnsafeStandalone) {
    throw new AppError(503, "TRANSACTIONS_UNAVAILABLE",
      "MongoDB multi-document transactions are unavailable (standalone server). Configure an isolated Inventra replica set or Atlas for atomic sales. For local demo only, set ALLOW_UNSAFE_STANDALONE_SALES=true to use compensating fallback with documented risk.");
  }

  // Explicitly allowed fallback (NOT equivalent to atomic transaction).
  const deducted: { productId: ObjectId; qty: number }[] = [];
  let persisted = false;
  try {
    for (const item of saleItems) {
      const res = await db.collection("products").findOneAndUpdate(
        { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity }, $set: { updatedAt: now } },
        { returnDocument: "after" }
      );
      if (!res) throw new AppError(409, "INSUFFICIENT_STOCK", `Insufficient stock for ${item.name} (${item.sku})`);
      deducted.push({ productId: item.productId, qty: item.quantity });
      await db.collection("stockMovements").insertOne({
        productId: item.productId, sku: item.sku, name: item.name,
        type: "sale", delta: -item.quantity, stockAfter: (res as any).stock,
        reason: `Sale ${saleDoc.transactionId}`,
        saleTransactionId: saleDoc.transactionId,
        createdBy: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
        createdAt: now,
      });
    }
    const inserted = await db.collection("sales").insertOne(saleDoc);
    persisted = true;
    await db.collection("activityLogs").insertOne({
      action: "sale.created",
      actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
      entity: { type: "sale", id: String(inserted.insertedId), label: saleDoc.transactionId },
      details: { totalPesewas, itemCount: saleItems.length, transactionMode: "standalone_compensating_fallback" },
      createdAt: now,
    });
    return { _id: inserted.insertedId, ...saleDoc, transactionMode: "standalone_compensating_fallback" };
  } catch (err) {
    if (persisted) throw err;
    // best-effort compensation (not atomic)
    for (const d of deducted) {
      try {
        const restored = await db.collection("products").findOneAndUpdate({ _id: d.productId }, { $inc: { stock: d.qty }, $set: { updatedAt: new Date() } }, { returnDocument: "after" });
        if (!restored) throw new Error("Missing product during compensation");
        await db.collection("stockMovements").insertOne({
          productId: d.productId, type: "adjustment", delta: d.qty, stockAfter: restored.stock, reason: `Compensation rollback for failed sale ${saleDoc.transactionId}`,
          saleTransactionId: saleDoc.transactionId, createdBy: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role }, createdAt: new Date(),
        } as any);
      } catch (compErr) {
        console.error("COMPENSATION_FAILED", { saleTransactionId: saleDoc.transactionId, productId: String(d.productId), compErr });
      }
    }
    if (isDuplicateKey(err) && idempotencyKey) {
      const existing = await db.collection("sales").findOne({ idempotencyKey, "createdBy.userId": new ObjectId(actor.userId) });
      if (existing) return existing;
    }
    throw err;
  }
}

export async function listSales(query: any) {
  const db = getDb();
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;
  const filter: any = {};
  if (query.status) filter.status = query.status;
  if (query.search) {
    const rx = new RegExp(String(query.search).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ transactionId: rx }, { "items.name": rx }, { "items.sku": rx }, { "customer.name": rx }];
  }
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(String(query.from));
    if (query.to) filter.createdAt.$lte = new Date(String(query.to));
  }
  const [items, total] = await Promise.all([
    db.collection("sales").find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    db.collection("sales").countDocuments(filter),
  ]);
  return { items, pagination: pagination(page, limit, total) };
}
