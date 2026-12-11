import { connectToDatabase, closeDatabase } from "../database/mongo.js";
import { ensureCollectionsAndIndexes } from "../database/init.js";
import { config } from "../config/env.js";

async function main() {
  const db = await connectToDatabase();
  await ensureCollectionsAndIndexes(db);
  console.log(`Initialized Inventra database: ${db.databaseName}`);
  console.log(`Allowed DB target confirmed: ${config.mongoDbName}`);
  await closeDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
