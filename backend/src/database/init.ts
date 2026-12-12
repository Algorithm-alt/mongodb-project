import { Db } from "mongodb";
import { COLLECTIONS } from "./collections.js";
import { assertAllowedDbName } from "../config/env.js";

export async function ensureCollectionsAndIndexes(db: Db) {
  assertAllowedDbName(db.databaseName);
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name));

  const ensure = async (name: string, options?: Parameters<Db["createCollection"]>[1]) => {
    if (!existing.has(name)) await db.createCollection(name, options);
  };

  await ensure(COLLECTIONS.products, {
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["sku","name","category","brand","description","pricePesewas","stock","reorderLevel","supplier","tags","isActive","createdAt","updatedAt"],
        properties: {
          sku: { bsonType: "string", minLength: 1 },
          name: { bsonType: "string", minLength: 1 },
          category: { bsonType: "string", minLength: 1 },
          brand: { bsonType: "string", minLength: 1 },
          description: { bsonType: "string" },
          pricePesewas: { bsonType: ["int","long"], minimum: 0 },
          stock: { bsonType: "int", minimum: 0 },
          reorderLevel: { bsonType: "int", minimum: 0 },
          supplier: {
            bsonType: "object",
            required: ["name","location"],
            properties: { name: { bsonType: "string" }, location: { bsonType: "string" }, contact: { bsonType: ["string","null"] } }
          },
          tags: { bsonType: "array", items: { bsonType: "string" } },
          images: { bsonType: "array", items: { bsonType: "string" } },
          isActive: { bsonType: "bool" },
          createdAt: { bsonType: "date" },
          updatedAt: { bsonType: "date" }
        }
      }
    }
  });

  await ensure(COLLECTIONS.sales, {
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["transactionId","items","subtotalPesewas","totalPesewas","paymentMethod","status","createdBy","createdAt"],
        properties: {
          transactionId: { bsonType: "string" },
          idempotencyKey: { bsonType: ["string","null"] },
          items: { bsonType: "array", minItems: 1 },
          subtotalPesewas: { bsonType: ["int","long"], minimum: 0 },
          discountPesewas: { bsonType: ["int","long"], minimum: 0 },
          totalPesewas: { bsonType: ["int","long"], minimum: 0 },
          paymentMethod: { bsonType: "string" },
          status: { bsonType: "string" },
          customer: { bsonType: ["object","null"] },
          createdBy: { bsonType: "object" },
          createdAt: { bsonType: "date" }
        }
      }
    }
  });

  await ensure(COLLECTIONS.users);
  await ensure(COLLECTIONS.customers);
  await ensure(COLLECTIONS.stockMovements);
  await ensure(COLLECTIONS.activityLogs);
  await ensure(COLLECTIONS.sessions);
  await ensure(COLLECTIONS.settings);

  const products = db.collection(COLLECTIONS.products);
  await products.createIndex({ sku: 1 }, { unique: true, name: "uniq_sku" });
  await products.createIndex({ category: 1 }, { name: "idx_category" });
  await products.createIndex({ pricePesewas: 1 }, { name: "idx_pricePesewas" });
  await products.createIndex({ category: 1, pricePesewas: 1 }, { name: "idx_category_price" });
  await products.createIndex({ isActive: 1, stock: 1 }, { name: "idx_active_stock" });
  await products.createIndex({ name: "text", brand: "text", description: "text", sku: "text" }, { name: "text_search" });

  const sales = db.collection(COLLECTIONS.sales);
  await sales.createIndex({ transactionId: 1 }, { unique: true, name: "uniq_transactionId" });
  await sales.createIndex({ createdAt: -1 }, { name: "idx_sales_createdAt" });
  await sales.createIndex({ "items.productId": 1 }, { name: "idx_sales_productId" });
  await sales.createIndex({ status: 1, createdAt: -1 }, { name: "idx_sales_status_createdAt" });
  await sales.createIndex(
    { idempotencyKey: 1, "createdBy.userId": 1 },
    { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } }, name: "uniq_idempotency" }
  );

  await db.collection(COLLECTIONS.users).createIndex({ email: 1 }, { unique: true, name: "uniq_email" });
  await db.collection(COLLECTIONS.stockMovements).createIndex({ productId: 1, createdAt: -1 }, { name: "idx_stock_product_time" });
  await db.collection(COLLECTIONS.activityLogs).createIndex({ createdAt: -1 }, { name: "idx_activity_time" });
  await db.collection(COLLECTIONS.activityLogs).createIndex({ createdAt: -1, _id: -1 }, { name: "idx_activity_cursor" });
  await db.collection(COLLECTIONS.customers).createIndex({ email: 1 }, { name: "idx_customer_email" });
}
