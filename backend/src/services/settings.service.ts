import { ObjectId } from "mongodb";
import { matchesPassword, hashPassword, publicUser } from './password.js';
import { getDb } from "../database/mongo.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser } from "../middleware/auth.js";
import { recordActivity } from "./activity.service.js";

const SETTINGS_KEY = "app";

export const DEFAULT_SETTINGS = {
  companyName: "Inventra Electronics",
  currency: "GHS",
  defaultReorderLevel: 5,
  supportEmail: "support@inventra.local",
  theme: "light" as "light" | "dark",
};

export async function getSettings() {
  const db = getDb();
  const doc = await db.collection("settings").findOne({ key: SETTINGS_KEY });
  if (!doc) return { ...DEFAULT_SETTINGS };
  const { _id, key, ...rest } = doc as any;
  return { ...DEFAULT_SETTINGS, ...rest };
}

export async function updateSettings(input: Record<string, unknown>, actor: AuthUser) {
  const db = getDb();
  const update = { ...input, updatedAt: new Date(), updatedBy: { userId: new ObjectId(actor.userId), name: actor.name } };
  const result = await db.collection("settings").findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $set: update, $setOnInsert: { key: SETTINGS_KEY, createdAt: new Date() } },
    { upsert: true, returnDocument: "after" }
  );
  await recordActivity("settings.updated", actor, { type: "settings", id: SETTINGS_KEY, label: "Business settings" }, { fields: Object.keys(input) });
  const { _id, key, ...rest } = result as any;
  return { ...DEFAULT_SETTINGS, ...rest };
}

export async function updateProfile(actor: AuthUser, input: { name?: string; email?: string }) {
  const db = getDb();
  const update: any = { updatedAt: new Date() };
  if (input.name !== undefined) update.name = input.name.trim();
  if (input.email !== undefined) {
    const email = input.email.trim().toLowerCase();
    const existing = await db.collection("users").findOne({ email });
    if (existing && String((existing as any)._id) !== actor.userId) throw new AppError(409, "DUPLICATE_KEY", "A user with this email already exists");
    update.email = email;
  }
  const result = await db.collection("users").findOneAndUpdate(
    { _id: new ObjectId(actor.userId) },
    { $set: update, ...(update.email && update.email !== actor.email ? { $unset: { recoveryId: '' } } : {}) },
    { returnDocument: "after", projection: publicUser }
  );
  if (!result) throw new AppError(404, "NOT_FOUND", "User not found");
  await recordActivity("user.profile_updated", actor, { type: "user", id: actor.userId, label: (result as any).name }, { fields: Object.keys(input) });
  return result;
}

export async function changePassword(actor: AuthUser, currentPassword: string, newPassword: string) {
  const db = getDb();
  const user: any = await db.collection("users").findOne({ _id: new ObjectId(actor.userId) });
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");
  const ok = await matchesPassword(currentPassword, user.passwordHash);
  if (!ok) throw new AppError(400, "INVALID_PASSWORD", "Current password is incorrect");
  if (await matchesPassword(newPassword, user.passwordHash)) throw new AppError(400, "SAME_PASSWORD", "New password must differ from the current password");
  const passwordHash = await hashPassword(newPassword);
  const result = await db.collection("users").updateOne({ _id: user._id, passwordHash: user.passwordHash, isActive:true }, { $set: { passwordHash, updatedAt: new Date() }, $inc: { tokenVersion: 1 }, $unset:{ recoveryId:'' } });
  if (!result.modifiedCount) throw new AppError(409, 'STALE_PASSWORD', 'Please sign in again');
  await recordActivity("user.password_changed", actor, { type: "user", id: actor.userId, label: user.name }, {});
  return { changed: true };
}
