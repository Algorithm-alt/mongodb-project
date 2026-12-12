import { ObjectId, type Filter } from "mongodb";
import bcrypt from "bcryptjs";
import { getDb } from "../database/mongo.js";
import { config } from "../config/env.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser, Role } from "../middleware/auth.js";
import { recordActivity } from "./activity.service.js";

const ROLES: Role[] = ["admin", "inventory_manager", "sales_officer", "viewer"];

export interface UserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
  isActive?: boolean;
}

function escapeRegex(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

async function assertNotLastAdmin(target: any, willRemainActiveAdmin: boolean) {
  if (willRemainActiveAdmin) return;
  if (!target || target.role !== "admin" || !target.isActive) return;
  const activeAdmins = await getDb().collection("users").countDocuments({ role: "admin", isActive: true });
  if (activeAdmins <= 1) throw new AppError(409, "LAST_ADMIN", "Cannot remove or demote the last active admin");
}

import { pagination } from "../utils/pagination.js";

export async function listUsers(query: any) {
  const db = getDb();
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter: Filter<any> = {};
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search).slice(0, 100)), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (query.role && ROLES.includes(query.role)) filter.role = query.role;

  const [items, total] = await Promise.all([
    db.collection("users").find(filter, { projection: { passwordHash: 0 } }).sort({ createdAt: -1, _id: 1 }).skip(skip).limit(limit).toArray(),
    db.collection("users").countDocuments(filter),
  ]);
  return { items, pagination: pagination(page, limit, total) };
}

export async function createUser(input: UserInput, actor: AuthUser) {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const existing = await db.collection("users").findOne({ email });
  if (existing) throw new AppError(409, "DUPLICATE_KEY", "A user with this email already exists");
  const now = new Date();
  const passwordHash = await bcrypt.hash(input.password, config.bcryptSaltRounds);
  const doc = {
    name: input.name.trim(),
    email,
    passwordHash,
    role: input.role,
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  };
  const result = await db.collection("users").insertOne(doc);
  await recordActivity("user.created", actor, { type: "user", id: String(result.insertedId), label: doc.name }, { email, role: doc.role });
  const { passwordHash: _omit, ...safe } = doc;
  return { _id: result.insertedId, ...safe };
}

export async function updateUser(id: string, input: Partial<UserInput>, actor: AuthUser) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid user id");
  const target: any = await db.collection("users").findOne({ _id: new ObjectId(id) });
  if (!target) throw new AppError(404, "NOT_FOUND", "User not found");

  const nextRole = (input.role ?? target.role) as Role;
  const nextActive = input.isActive ?? target.isActive;
  await assertNotLastAdmin(target, nextRole === "admin" && nextActive === true);

  const update: any = { updatedAt: new Date() };
  if (input.name !== undefined) update.name = input.name.trim();
  if (input.role !== undefined) update.role = input.role;
  if (input.isActive !== undefined) update.isActive = input.isActive;
  if (input.email !== undefined) {
    const email = input.email.trim().toLowerCase();
    if (email !== target.email) {
      const exists = await db.collection("users").findOne({ email });
      if (exists) throw new AppError(409, "DUPLICATE_KEY", "A user with this email already exists");
      update.email = email;
    }
  }
  if (input.password) update.passwordHash = await bcrypt.hash(input.password, config.bcryptSaltRounds);

  const revoke = input.password || input.isActive === false;
  const result = await db.collection("users").findOneAndUpdate({ _id: new ObjectId(id) }, { $set: update, ...(revoke ? { $inc: { tokenVersion: 1 } } : {}) }, { returnDocument: "after", projection: { passwordHash: 0 } });
  await recordActivity("user.updated", actor, { type: "user", id, label: (result as any)?.name }, { fields: Object.keys(input) });
  return result;
}

export async function deleteUser(id: string, actor: AuthUser) {
  const db = getDb();
  if (!ObjectId.isValid(id)) throw new AppError(400, "INVALID_ID", "Invalid user id");
  if (id === actor.userId) throw new AppError(409, "CANNOT_DELETE_SELF", "You cannot delete your own account");
  const target: any = await db.collection("users").findOne({ _id: new ObjectId(id) });
  if (!target) throw new AppError(404, "NOT_FOUND", "User not found");
  if (target.role === "admin" && target.isActive) {
    const activeAdmins = await db.collection("users").countDocuments({ role: "admin", isActive: true });
    if (activeAdmins <= 1) throw new AppError(409, "LAST_ADMIN", "Cannot delete the last active admin");
  }
  await db.collection("users").deleteOne({ _id: new ObjectId(id) });
  await recordActivity("user.deleted", actor, { type: "user", id, label: target.name }, { email: target.email });
  return { deleted: true };
}
