import { Router } from "express";
import { checkDatabaseHealth } from "../database/mongo.js";
import { authRouter } from "./auth.routes.js";
import { productsRouter } from "./products.routes.js";
import { inventoryRouter } from "./inventory.routes.js";
import { salesRouter } from "./sales.routes.js";
import { analyticsRouter } from "./analytics.routes.js";

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res, next) => {
  try {
    const db = await checkDatabaseHealth();
    res.json({ status: "ok", service: "inventra-api", database: db, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/products", productsRouter);
apiRouter.use("/inventory", inventoryRouter);
apiRouter.use("/sales", salesRouter);
apiRouter.use("/analytics", analyticsRouter);
