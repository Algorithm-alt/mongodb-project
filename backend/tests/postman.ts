import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import bcrypt from "bcryptjs";

Object.assign(process.env, {
  NODE_ENV: "test", MONGODB_URI: "mongodb://127.0.0.1:27017", MONGODB_DB_NAME: "inventra_test_db",
  ALLOW_UNSAFE_STANDALONE_SALES: "true", JWT_SECRET: randomBytes(32).toString("hex"), BCRYPT_SALT_ROUNDS: "4",
});
const { connectToDatabase, closeDatabase } = await import("../src/database/mongo.js");
const { ensureCollectionsAndIndexes } = await import("../src/database/init.js");
const { createApp } = await import("../src/app.js");
const db = await connectToDatabase();
let disposable = false;
const server = createApp().listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string" || db.databaseName !== "inventra_test_db" || await db.listCollections().hasNext()) throw new Error("An empty local test database is required");
  disposable = true;
  await ensureCollectionsAndIndexes(db);
  const password = randomBytes(24).toString("hex");
  await db.collection("users").insertOne({ name: "Test Admin", email: "admin@inventra.test", passwordHash: await bcrypt.hash(password, 4), role: "admin", isActive: true });
  const cli = spawn("postman", ["collection", "run", "postman/Inventra.postman_collection.json", "--env-var", `baseUrl=http://127.0.0.1:${address.port}`,
    "--env-var", "adminEmail=admin@inventra.test", "--env-var", `adminPassword=${password}`], {stdio: "inherit"});
  const [code] = await once(cli, "exit");
  process.exitCode = code ?? 1;
} finally {
  server.close();
  if (disposable) await db.dropDatabase();
  await closeDatabase();
}
