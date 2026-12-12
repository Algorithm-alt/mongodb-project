import { connectToDatabase, closeDatabase } from "../database/mongo.js";
import { config, assertAllowedDbName } from "../config/env.js";

async function main() {
  const dbName = assertAllowedDbName(config.mongoDbName);
  if (process.env.CONFIRM_RESET_DB !== dbName || !config.mongoUri.startsWith("mongodb://127.0.0.1:")) throw new Error("Local reset requires CONFIRM_RESET_DB matching the target");
  const db = await connectToDatabase();
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  for (const c of collections) {
    await db.collection(c.name).deleteMany({});
  }
  console.log(`Cleared collections in ${db.databaseName}: ${collections.map(c => c.name).join(", ")}`);
  await closeDatabase();
}

main().catch((err) => { console.error(err); process.exit(1); });
