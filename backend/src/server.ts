import { createApp } from "./app.js";
import { ensureAuthStorage } from './database/init.js';
import { config } from "./config/env.js";
import { connectToDatabase, closeDatabase } from "./database/mongo.js";

async function start() {
  await ensureAuthStorage(await connectToDatabase());
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`Inventra API listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
