import { z } from "zod";
import { AppError } from "./error.js";
import { Request, Response, NextFunction } from "express";

export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError(400, "VALIDATION_ERROR", "Invalid request body", result.error.flatten()));
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new AppError(400, "VALIDATION_ERROR", "Invalid query parameters", result.error.flatten()));
    }
    (req as any).validatedQuery = result.data;
    next();
  };
}
