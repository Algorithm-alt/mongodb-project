import { connectToDatabase, closeDatabase } from "../database/mongo.js";
import { config, assertAllowedDbName } from "../config/env.js";

async function main() {
  const dbName = assertAllowedDbName(config.mongoDbName);
  if (dbName === "inventra_benchmark_db") {
    // allow reset for benchmark too, but be explicit
  }
  const db = await connectToDatabase();
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  for (const c of collections) {
    await db.collection(c.name).deleteMany({});
  }
  console.log(`Cleared collections in ${db.databaseName}: ${collections.map(c => c.name).join(", ")}`);
  await closeDatabase();
}

main().catch((err) => { console.error(err); process.exit(1); });
