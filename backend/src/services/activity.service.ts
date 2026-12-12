import { ObjectId, type Filter } from "mongodb";
import { getDb } from "../database/mongo.js";
import type { AuthUser } from "../middleware/auth.js";

export async function recordActivity(
  action: string,
  actor: AuthUser,
  entity: { type: string; id?: string; label?: string },
  details: Record<string, unknown> = {}
) {
  const db = getDb();
  await db.collection("activityLogs").insertOne({
    action,
    actor: { userId: new ObjectId(actor.userId), name: actor.name, role: actor.role },
    entity,
    details,
    createdAt: new Date(),
  });
}

export async function listActivity(query: any) {
  const db = getDb();
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter: Filter<any> = {};
  if (query.action) filter.action = String(query.action);
  if (query.type) filter["entity.type"] = String(query.type);
  if (query.actorId) {
    if (ObjectId.isValid(String(query.actorId))) filter["actor.userId"] = new ObjectId(String(query.actorId));
  }
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(String(query.from));
    if (query.to) filter.createdAt.$lte = new Date(String(query.to));
  }

  const [items, total, actions] = await Promise.all([
    db.collection("activityLogs").find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).toArray(),
    db.collection("activityLogs").countDocuments(filter),
    db.collection("activityLogs").distinct("action"),
  ]);

  return {
    items,
    actions: (actions as string[]).sort(),
    pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) },
  };
}
