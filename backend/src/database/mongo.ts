import { MongoClient, Db } from "mongodb";
import { config, assertAllowedDbName } from "../config/env.js";

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToDatabase(): Promise<Db> {
  if (db) return db;
  const dbName = assertAllowedDbName(config.mongoDbName);
  client = new MongoClient(config.mongoUri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 10000,
  });
  await client.connect();
  db = client.db(dbName);
  await db.command({ ping: 1 });
  return db;
}

export function getDb(): Db {
  if (!db) throw new Error("Database not connected. Call connectToDatabase() first.");
  return db;
}

export function getClient(): MongoClient {
  if (!client) throw new Error("MongoClient not connected. Call connectToDatabase() first.");
  return client;
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

export async function checkDatabaseHealth() {
  const database = getDb();
  const ping = await database.command({ ping: 1 });
  return {
    ok: ping.ok === 1,
    dbName: database.databaseName,
    uriHost: new URL(config.mongoUri.replace("mongodb+srv://", "https://").replace("mongodb://", "http://")).host,
  };
}
