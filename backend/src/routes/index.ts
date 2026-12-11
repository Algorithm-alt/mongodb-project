import { Router } from "express";
import { checkDatabaseHealth } from "../database/mongo.js";

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res, next) => {
  try {
    const db = await checkDatabaseHealth();
    res.json({ status: "ok", service: "inventra-api", database: db, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});
