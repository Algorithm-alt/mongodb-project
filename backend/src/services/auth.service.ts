import { matchesPassword, publicUser } from './password.js';
import { minute, securityEvent, throttle } from './auth-limits.js';
import jwt, { type Secret, type SignOptions } from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { getDb } from "../database/mongo.js";
import { config } from "../config/env.js";
import { AppError } from "../middleware/error.js";
import type { AuthUser, Role } from "../middleware/auth.js";

export async function login(email: string, password: string, ip: string) {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const user = await db.collection("users").findOne<{ _id: ObjectId; email: string; passwordHash: string; name: string; role: Role; isActive: boolean; tokenVersion?: number }>({ email: normalized }, { projection: { ...publicUser, passwordHash: 1, tokenVersion: 1 } });
  const ok = await matchesPassword(password, user?.passwordHash);
  const allowed = ok && user?.isActive;
  const account = user ? `${user._id}:${user.tokenVersion ?? 0}` : normalized;
  await throttle('login.ip', ip, 5, 15 * minute, { login: allowed ? 'success' : 'failure' });
  const accountResult = await throttle('login.account', account, 5, 15 * minute, { login: allowed ? 'success' : 'failure' });
  if (!allowed || !user) {
    await securityEvent('login.failed', accountResult.key);
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  const payload: AuthUser = { userId: String(user._id), email: user.email, name: user.name, role: user.role };
  const secret: Secret = config.jwtSecret;
  const options: SignOptions = { expiresIn: config.jwtExpiresIn as SignOptions["expiresIn"] };
  const token = jwt.sign({ ...payload, version: user.tokenVersion ?? 0 }, secret, options);
  await db.collection("activityLogs").insertOne({
    action: "auth.login",
    actor: { userId: user._id, name: user.name, role: user.role },
    entity: { type: "user", id: String(user._id) },
    details: { email: user.email },
    createdAt: new Date(),
  });
  return { token, user: payload };
}

export async function getMe(userId: string) {
  const db = getDb();
  const user = await db.collection("users").findOne({ _id: new ObjectId(userId) }, { projection: publicUser });
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");
  return user;
}
