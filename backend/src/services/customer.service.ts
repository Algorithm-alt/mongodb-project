import { ObjectId, type Filter } from "mongodb";
import { pagination } from "../utils/pagination.js";
import { getDb } from "../database/mongo.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser } from "../middleware/auth.js";

export interface CustomerInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
}

function escapeRegex(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

export async function listCustomers(query: any) {
  const db = getDb();
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter: Filter<any> = {};
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search).slice(0, 100)), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { address: rx }];
  }

  const [items, total] = await Promise.all([
    db.collection("customers").find(filter).sort({ createdAt: -1, _id: 1 }).skip(skip).limit(limit).toArray(),
    db.collection("customers").countDocuments(filter),
  ]);
  return { items, pagination: pagination(page, limit, total) };
}

export async function getCustomerById(id: string) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid customer id");
  const customer: any = await db.collection("customers").findOne({ _id: new ObjectId(id) });
  if (!customer) throw new AppError(404, "NOT_FOUND", "Customer not found");

  const matchers: any[] = [];
  if (customer.email) matchers.push({ "customer.email": new RegExp(`^${escapeRegex(customer.email)}$`, "i") });
  if (customer.name) matchers.push({ "customer.name": new RegExp(`^${escapeRegex(customer.name)}$`, "i") });
  const saleFilter = matchers.length ? { status: "completed", $or: matchers } : { _id: { $in: [] } };

  const [purchaseHistory, statsAgg] = await Promise.all([
    db.collection("sales").find(saleFilter).sort({ createdAt: -1 }).limit(50).toArray(),
    db.collection("sales").aggregate([
      { $match: saleFilter },
      { $group: { _id: null, orders: { $sum: 1 }, units: { $sum: { $sum: "$items.quantity" } }, totalSpentPesewas: { $sum: "$totalPesewas" } } },
    ]).toArray(),
  ]);
  const stats = statsAgg[0] || { orders: 0, units: 0, totalSpentPesewas: 0 };

  return { customer, stats, purchaseHistory };
}

export async function createCustomer(input: CustomerInput, actor: AuthUser) {
  const db = getDb();
  const now = new Date();
  const doc = {
    name: input.name.trim(),
    email: input.email?.trim().toLowerCase() || null,
    phone: input.phone?.trim() || null,
    address: input.address?.trim() || null,
    notes: input.notes?.trim() || null,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
  const result = await db.collection("customers").insertOne(doc);
  await db.collection("activityLogs").insertOne({
    action: "customer.created",
    actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity: { type: "customer", id: String(result.insertedId), label: doc.name },
    details: { email: doc.email }, createdAt: now,
  });
  return { _id: result.insertedId, ...doc };
}

export async function updateCustomer(id: string, input: Partial<CustomerInput>, actor: AuthUser) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid customer id");
  const update: any = { ...input, updatedAt: new Date() };
  if (typeof update.name === "string") update.name = update.name.trim();
  if (typeof update.email === "string") update.email = update.email.trim().toLowerCase();
  const result = await db.collection("customers").findOneAndUpdate({ _id: new ObjectId(id) }, { $set: update }, { returnDocument: "after" });
  if (!result) throw new AppError(404, "NOT_FOUND", "Customer not found");
  await db.collection("activityLogs").insertOne({
    action: "customer.updated",
    actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity: { type: "customer", id, label: (result as any).name },
    details: { fields: Object.keys(input) }, createdAt: new Date(),
  });
  return result;
}

export async function deleteCustomer(id: string, actor: AuthUser) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid customer id");
  const existing = await db.collection("customers").findOne({ _id: new ObjectId(id) });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Customer not found");
  await db.collection("customers").deleteOne({ _id: new ObjectId(id) });
  await db.collection("activityLogs").insertOne({
    action: "customer.deleted",
    actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity: { type: "customer", id, label: (existing as any).name },
    details: {}, createdAt: new Date(),
  });
  return { deleted: true };
}
