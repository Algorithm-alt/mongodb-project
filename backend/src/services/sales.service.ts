import { ObjectId } from "mongodb";
import { getDb, getClient } from "../database/mongo.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser } from "../middleware/auth.js";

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
}

export async function createSale(input: SaleInput, actor: AuthUser) {
  const db = getDb();
  if (!input.items.length) throw new AppError(400, "VALIDATION_ERROR", "Sale must contain at least one item");
  const discountPesewas = Math.max(0, input.discountPesewas ?? 0);

  // load products and validate
  const productIds = input.items.map(i => {
    if (!ObjectId.isValid(i.productId)) throw new AppError(400, "INVALID_ID", `Invalid product id: ${i.productId}`);
    if (!Number.isInteger(i.quantity) || i.quantity <= 0) throw new AppError(400, "VALIDATION_ERROR", "Quantity must be a positive integer");
    return new ObjectId(i.productId);
  });
  const products = await db.collection("products").find({ _id: { $in: productIds } }).toArray();
  const map = new Map(products.map(p => [String(p._id), p]));
  for (const item of input.items) {
    const p = map.get(item.productId);
    if (!p) throw new AppError(404, "NOT_FOUND", `Product not found: ${item.productId}`);
    if (!(p as any).isActive) throw new AppError(409, "INACTIVE_PRODUCT", `Product is inactive: ${(p as any).name}`);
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
  if (discountPesewas > subtotalPesewas) throw new AppError(400, "VALIDATION_ERROR", "Discount cannot exceed subtotal");
  const totalPesewas = subtotalPesewas - discountPesewas;
  const now = new Date();
  const saleDoc = {
    transactionId: makeTxId(),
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

  // Try transaction if replica set; fallback to atomic conditional updates
  const client = getClient();
  let useTransaction = false;
  try {
    const hello: any = await db.command({ hello: 1 });
    useTransaction = !!hello.setName;
  } catch { useTransaction = false; }

  const deductAndInsert = async (session?: any) => {
    // atomic stock deductions with guard
    for (const item of saleItems) {
      const res = await db.collection("products").findOneAndUpdate(
        { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity }, $set: { updatedAt: now } },
        { returnDocument: "after", session }
      );
      if (!res) {
        throw new AppError(409, "INSUFFICIENT_STOCK", `Insufficient stock for ${item.name} (${item.sku})`);
      }
      await db.collection("stockMovements").insertOne({
        productId: item.productId, sku: item.sku, name: item.name,
        type: "sale", delta: -item.quantity, stockAfter: (res as any).stock,
        reason: `Sale ${saleDoc.transactionId}`,
        createdBy: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
        createdAt: now,
      }, { session });
    }
    const inserted = await db.collection("sales").insertOne(saleDoc as any, { session });
    await db.collection("activityLogs").insertOne({
      action: "sale.created",
      actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
      entity: { type: "sale", id: String(inserted.insertedId), label: saleDoc.transactionId },
      details: { totalPesewas, itemCount: saleItems.length },
      createdAt: now,
    }, { session });
    return { _id: inserted.insertedId, ...saleDoc };
  };

  if (useTransaction) {
    const session = client.startSession();
    try {
      let result: any;
      await session.withTransaction(async () => { result = await deductAndInsert(session); });
      return result;
    } finally {
      await session.endSession();
    }
  }

  // Standalone fallback: ordered atomic deductions then insert. Compensate on failure.
  const deducted: { productId: ObjectId; qty: number }[] = [];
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
        createdBy: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
        createdAt: now,
      });
    }
    const inserted = await db.collection("sales").insertOne(saleDoc as any);
    await db.collection("activityLogs").insertOne({
      action: "sale.created",
      actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
      entity: { type: "sale", id: String(inserted.insertedId), label: saleDoc.transactionId },
      details: { totalPesewas, itemCount: saleItems.length },
      createdAt: now,
    });
    return { _id: inserted.insertedId, ...saleDoc };
  } catch (err) {
    // compensate deducted stock
    for (const d of deducted) {
      await db.collection("products").updateOne({ _id: d.productId }, { $inc: { stock: d.qty }, $set: { updatedAt: new Date() } });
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
  return { items, pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) } };
}
