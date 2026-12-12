import { expect, it } from "vitest";
import { MongoClient } from "mongodb";
import { config, assertAllowedDbName } from "../src/config/env.js";
import { seedHistoricalSales } from "../src/scripts/db-seed.js";
import { verifyHistory } from "../src/scripts/history.js";
import { ensureCollectionsAndIndexes } from "../src/database/init.js";

it("preserves complete history on repeat and rejects a damaged batch without repairing it silently", async () => {
  const client = new MongoClient(config.mongoUri);
  const db = client.db(assertAllowedDbName(config.mongoDbName));
  expect(db.databaseName).toBe("inventra_test_db");
  expect(config.mongoUri).toBe("mongodb://127.0.0.1:27017");
  try {
    await ensureCollectionsAndIndexes(db);
    const admin = { _id: (await db.collection("users").insertOne({ name: "Seed tester" })).insertedId, name: "Seed tester", role: "admin" };
    const product = { name: "Keyboard", category: "Accessories", sku: "TEST", pricePesewas: 499, stock: 3, isActive: true,
      description: "Test", brand: "Test", supplier: { name:"Test", location:"Accra" }, tags:[], reorderLevel:2, createdAt:new Date(), updatedAt:new Date() };
    await db.collection("products").insertOne(product);
    await db.collection("sales").insertOne({ transactionId: "unrelated", items:[{quantity:1}], subtotalPesewas:1, totalPesewas:1, paymentMethod:"cash", status:"completed", createdBy:admin, createdAt:new Date() });
    const snapshot = () => Promise.all(["products", "sales", "stockMovements", "activityLogs"].map(name => db.collection(name).find().sort({ _id: 1 }).toArray()));
    await seedHistoricalSales(db, admin);
    const first = await snapshot();
    expect(first[0][0].stock).toBe(3);
    expect(first[1]).toHaveLength(301);
    expect(await verifyHistory(db)).toMatchObject({ sales: 300, uniqueTransactions: 300, movements: 301, errors: 0 });
    await seedHistoricalSales(db, admin);
    expect(await snapshot()).toEqual(first);
    await db.collection("stockMovements").deleteOne({ type: "sale" });
    const partial = await snapshot();
    await expect(seedHistoricalSales(db, admin)).rejects.toThrow(/movement/);
    expect(await snapshot()).toEqual(partial);
  } finally {
    await db.dropDatabase();
    await client.close();
  }
});
