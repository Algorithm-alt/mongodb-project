import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { AppError } from "./error.js";
import { ObjectId } from "mongodb";
import { getDb } from "../database/mongo.js";

export type Role = "admin" | "inventory_manager" | "sales_officer" | "viewer";
export interface AuthUser { userId: string; email: string; name: string; role: Role; }

declare global {
  namespace Express { interface Request { user?: AuthUser } }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  let payload: AuthUser & { version?: number };
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] }) as typeof payload;
    if (!ObjectId.isValid(payload.userId)) throw new Error();
  } catch {
    next(new AppError(401, "UNAUTHORIZED", "Invalid or expired token"));
    return;
  }
  try {
    const current = await getDb().collection("users").findOne({ _id: new ObjectId(payload.userId), isActive: true },
      { projection: { email: 1, role: 1, name: 1, tokenVersion: 1 } });
    if (!current || (current.tokenVersion ?? 0) !== (payload.version ?? 0)) return next(new AppError(401, "UNAUTHORIZED", "Sign in again"));
    req.user = { userId: payload.userId, email: current.email, name: current.name, role: current.role };
    next();
  } catch (err) { next(err); }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    if (!roles.includes(req.user.role)) return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
    next();
  };
}
