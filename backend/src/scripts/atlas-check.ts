import { assertAtlasUri, config } from "../config/env.js";
import { connectToDatabase, closeDatabase } from "../database/mongo.js";
import { COLLECTIONS } from "../database/collections.js";

assertAtlasUri(config.mongoUri);
try {
  const db = await connectToDatabase();
  const hello = await db.command({ hello: 1 });
  const collections = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name));
  const missing = Object.values(COLLECTIONS).filter(name => !collections.has(name));
  const transactions = Boolean(hello.setName || hello.msg === "isdbgrid");
  console.log({ database: db.databaseName, ping: true, transactions, missing });
  if (missing.length || !transactions) process.exitCode = 1;
} catch {
  console.error("Atlas check failed. Check the IP access list, TLS, credentials and database permissions.");
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
