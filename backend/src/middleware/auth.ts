import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { AppError } from "./error.js";

export type Role = "admin" | "inventory_manager" | "sales_officer" | "viewer";
export interface AuthUser { userId: string; email: string; name: string; role: Role; }

declare global {
  namespace Express { interface Request { user?: AuthUser } }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : (req.cookies?.inventra_token as string | undefined);
  if (!token) return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  try {
    const payload = jwt.verify(token, config.jwtSecret) as AuthUser;
    req.user = payload;
    next();
  } catch {
    next(new AppError(401, "UNAUTHORIZED", "Invalid or expired token"));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    if (!roles.includes(req.user.role)) return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
    next();
  };
}
