import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { config } from "./config/env.js";
import { apiRouter } from "./routes/index.js";
import { AppError, errorHandler, notFoundHandler } from "./middleware/error.js";

export function createApp() {
  const app = express();
  app.set("query parser", "simple");
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  if (config.nodeEnv !== "test") app.use(morgan(":method :status :response-time ms"));
  app.use((req, _res, next) => {
    for (const [name, value] of Object.entries(req.query)) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name) || typeof value !== "string" || value.length > 500) {
        return next(new AppError(400, "INVALID_QUERY", "Expected scalar query parameters"));
      }
      if (["limit", "page"].includes(name) && !/^[1-9]\d{0,6}$/.test(value)) return next(new AppError(400, "INVALID_QUERY", "Invalid page or limit"));
    }
    next();
  });
  app.use("/api/v1/auth/login", rateLimit({ windowMs: 900000, limit: 12, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));

  app.get("/", (_req, res) => res.json({ name: "Inventra API", status: "ok" }));
  app.use("/api/v1", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
