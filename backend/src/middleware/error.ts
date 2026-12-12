import { Request, Response, NextFunction } from "express";

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;
  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    if (err.statusCode === 429) res.setHeader('Retry-After', String((err.details as {retryAfter:number}).retryAfter));
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }
  if (err && typeof err === "object" && "code" in err && (err as { code: number }).code === 11000) {
    return res.status(409).json({ error: { code: "DUPLICATE_KEY", message: "A record with this value already exists." } });
  }
  if (err instanceof Error && "status" in err && (err.status === 400 || err.status === 413)) {
    return res.status(err.status).json({ error: { code: "INVALID_BODY", message: "Malformed or oversized request" } });
  }
  console.error("Unhandled error:", err instanceof Error ? err.name : "Unknown");
  return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Internal server error" } });
}
