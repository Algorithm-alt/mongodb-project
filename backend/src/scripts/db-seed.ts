import type { Db } from "mongodb";
import { pathToFileURL } from "node:url";
import { HISTORY_BATCH, HISTORY_TRANSACTIONS, historyExists, verifyHistory } from "./history.js";
import bcrypt from "bcryptjs";
import { connectToDatabase, closeDatabase } from "../database/mongo.js";
import { ensureCollectionsAndIndexes } from "../database/init.js";
import { config, assertAllowedDbName } from "../config/env.js";

const CATEGORIES = ["Laptops","Smartphones","Desktops","Accessories","Monitors","Storage devices","Audio equipment","Networking equipment"] as const;
const BRANDS = ["HP","Dell","Lenovo","Samsung","Apple","Logitech","SanDisk","JBL","TP-Link","Cisco"] as const;

const SEED_ADMIN_NAME = process.env.SEED_ADMIN_NAME?.trim() || "Kofi Asante";
const HISTORY_END = new Date("2026-12-11T18:00:00.000Z");
const HISTORY_START = new Date(HISTORY_END.getTime() - 179 * 24 * 60 * 60 * 1000);

function pick<T>(arr: readonly T[], i: number) { return arr[i % arr.length]; }

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function seedHistoricalSales(db: Db, admin: any) {
  assertAllowedDbName(db.databaseName);
  if (await historyExists(db)) {
    await verifyHistory(db);
    console.log(`Verified existing ${HISTORY_BATCH}; no changes.`);
    return;
  }
  const products = await db.collection("products").find({ isActive: true }).sort({ sku: 1 }).toArray();
  if (!products.length) {
    console.log("No active products; skipping historical sales seed.");
    return;
  }
  const customers = await db.collection("customers").find({ email: { $in: ["ama.mensah@example.com", "kwame.boateng@example.com"] } }).sort({ email: 1 }).toArray();
  const rng = mulberry32(0x1A2B3C4D);
  const payments = ["cash", "cash", "mobile_money", "mobile_money", "card", "bank_transfer"];
  const span = HISTORY_END.getTime() - HISTORY_START.getTime();
  const sales: any[] = [];

  for (let i = 0; i < HISTORY_TRANSACTIONS; i++) {
    const createdAt = new Date(HISTORY_START.getTime() + Math.floor(rng() * span));
    const itemCount = 1 + Math.floor(rng() * 4);
    const chosen = new Set<number>();
    while (chosen.size < Math.min(itemCount, products.length)) chosen.add(Math.floor(rng() * products.length));

    const items = [...chosen].map((idx) => {
      const p: any = products[idx];
      const maxQty = ["Accessories", "Storage devices", "Audio equipment"].includes(p.category) ? 4 : 2;
      const quantity = 1 + Math.floor(rng() * maxQty);
      return {
        productId: p._id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        unitPricePesewas: p.pricePesewas,
        quantity,
        lineTotalPesewas: p.pricePesewas * quantity,
      };
    });

    const subtotalPesewas = items.reduce((sum, item) => sum + item.lineTotalPesewas, 0);
    const discountPesewas = rng() < 0.18 ? Math.round(subtotalPesewas * (0.02 + rng() * 0.06)) : 0;
    const customer = customers.length && rng() < 0.3
      ? (() => {
          const c: any = customers[Math.floor(rng() * customers.length)];
          return { name: c.name, phone: c.phone, email: c.email };
        })()
      : null;

    sales.push({
      transactionId: `DEMO-${HISTORY_BATCH.toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
      idempotencyKey: null,
      items,
      subtotalPesewas,
      discountPesewas,
      totalPesewas: subtotalPesewas - discountPesewas,
      paymentMethod: payments[Math.floor(rng() * payments.length)],
      status: "completed",
      customer,
      notes: "Fictional demonstration record",
      createdBy: { userId: admin._id, name: admin.name, role: admin.role },
      createdAt,
      isDemo: true,
      demoBatch: HISTORY_BATCH,
    });
  }

  sales.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const sold = new Map<string, number>();
  for (const sale of sales) {
    for (const item of sale.items) {
      const key = String(item.productId);
      sold.set(key, (sold.get(key) || 0) + item.quantity);
    }
  }

  const openingDate = new Date(HISTORY_START.getTime() - 24 * 60 * 60 * 1000);
  const running = new Map<string, number>();
  const movements: any[] = [];

  for (const p of products as any[]) {
    const totalSold = sold.get(String(p._id)) || 0;
    if (!totalSold) continue;
    const opening = p.stock + totalSold;
    running.set(String(p._id), opening);
    movements.push({
      productId: p._id,
      sku: p.sku,
      name: p.name,
      type: "adjustment",
      delta: totalSold,
      stockAfter: opening,
      reason: `Fictional historical opening balance (${HISTORY_BATCH})`,
      demoBatch: HISTORY_BATCH,
      createdBy: { userId: admin._id, name: admin.name, role: admin.role },
      createdAt: openingDate,
    });
  }

  for (const sale of sales) {
    for (const item of sale.items) {
      const key = String(item.productId);
      const stockAfter = (running.get(key) || 0) - item.quantity;
      running.set(key, stockAfter);
      movements.push({
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        type: "sale",
        delta: -item.quantity,
        stockAfter,
        reason: `Sale ${sale.transactionId}`,
        saleTransactionId: sale.transactionId,
        demoBatch: HISTORY_BATCH,
        createdBy: { userId: admin._id, name: admin.name, role: admin.role },
        createdAt: sale.createdAt,
      });
    }
  }

  await db.collection("sales").insertMany(sales);
  if (movements.length) await db.collection("stockMovements").insertMany(movements, { ordered: false });
  await db.collection("activityLogs").insertOne({
    action: "seed.demo_history",
    actor: { userId: admin._id, name: admin.name, role: admin.role },
    entity: { type: "dataset", id: HISTORY_BATCH },
    details: {
      transactions: sales.length,
      from: HISTORY_START.toISOString(),
      to: HISTORY_END.toISOString(),
      note: "Fictional demonstration records; product balances preserved by matching opening movements.",
    },
    demoBatch: HISTORY_BATCH,
    createdAt: new Date(),
  });

  await verifyHistory(db);
  console.log(`Seeded ${sales.length} fictional demo sales (${movements.length} consistent stock movements).`);
}

async function main() {
  const dbName = assertAllowedDbName(config.mongoDbName);
  const db = await connectToDatabase();
  await ensureCollectionsAndIndexes(db);

  const users = db.collection("users");
  const existingAdmin = await users.findOne({ email: config.seedAdminEmail });
  if (!existingAdmin) {
    if (config.seedAdminPassword.length < 12 || Buffer.byteLength(config.seedAdminPassword) > 72) throw new Error("Set a private SEED_ADMIN_PASSWORD (12 characters minimum, 72 bytes maximum)");
    const passwordHash = await bcrypt.hash(config.seedAdminPassword, config.bcryptSaltRounds);
    await users.insertOne({
      name: SEED_ADMIN_NAME,
      email: config.seedAdminEmail.toLowerCase(),
      passwordHash,
      role: "admin",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log("Seeded admin user:", config.seedAdminEmail);
  } else {
    console.log("Admin user already exists; skipping.");
  }

  const products = db.collection("products");
  const count = await products.countDocuments();
  if (count === 0) {
    const now = new Date();
    const sample = [
      { sku:"LAP-HP-840", name:"HP EliteBook 840", category:"Laptops", brand:"HP", description:"14-inch business laptop for office productivity.", pricePesewas:850000, stock:12, reorderLevel:3, supplier:{name:"TechSource Ghana",location:"Accra"}, tags:["business","laptop"], images:[] },
      { sku:"LAP-DEL-5420", name:"Dell Latitude 5420", category:"Laptops", brand:"Dell", description:"Reliable business laptop with strong performance.", pricePesewas:920000, stock:8, reorderLevel:3, supplier:{name:"TechSource Ghana",location:"Accra"}, tags:["business","laptop"], images:[] },
      { sku:"LAP-LEN-T480", name:"Lenovo ThinkPad T480", category:"Laptops", brand:"Lenovo", description:"Durable ThinkPad for professional workloads.", pricePesewas:780000, stock:5, reorderLevel:2, supplier:{name:"CompuHub",location:"Kumasi"}, tags:["business","thinkpad"], images:[] },
      { sku:"PHN-SAM-A55", name:"Samsung Galaxy A55", category:"Smartphones", brand:"Samsung", description:"Mid-range smartphone with vibrant display.", pricePesewas:520000, stock:20, reorderLevel:5, supplier:{name:"MobileWorld",location:"Accra"}, tags:["android","phone"], images:[] },
      { sku:"PHN-APP-15", name:"Apple iPhone 15", category:"Smartphones", brand:"Apple", description:"Premium smartphone with advanced camera.", pricePesewas:1450000, stock:6, reorderLevel:2, supplier:{name:"MobileWorld",location:"Accra"}, tags:["ios","phone"], images:[] },
      { sku:"ACC-LOG-M185", name:"Logitech Wireless Mouse", category:"Accessories", brand:"Logitech", description:"Comfortable wireless mouse for everyday use.", pricePesewas:25000, stock:45, reorderLevel:10, supplier:{name:"OfficeMart",location:"Takoradi"}, tags:["mouse","wireless"], images:[] },
      { sku:"ACC-HP-KB100", name:"HP USB Keyboard", category:"Accessories", brand:"HP", description:"Full-size USB keyboard.", pricePesewas:18000, stock:30, reorderLevel:8, supplier:{name:"OfficeMart",location:"Takoradi"}, tags:["keyboard","usb"], images:[] },
      { sku:"MON-SAM-24", name:"Samsung 24-inch Monitor", category:"Monitors", brand:"Samsung", description:"Full HD monitor for work and study.", pricePesewas:210000, stock:10, reorderLevel:3, supplier:{name:"ScreenPlus",location:"Accra"}, tags:["monitor","display"], images:[] },
      { sku:"STO-SD-64", name:"SanDisk 64GB Flash Drive", category:"Storage devices", brand:"SanDisk", description:"Portable USB flash storage.", pricePesewas:9000, stock:60, reorderLevel:15, supplier:{name:"DataStore",location:"Accra"}, tags:["usb","storage"], images:[] },
      { sku:"AUD-JBL-GO4", name:"JBL Bluetooth Speaker", category:"Audio equipment", brand:"JBL", description:"Compact portable Bluetooth speaker.", pricePesewas:65000, stock:18, reorderLevel:5, supplier:{name:"SoundHub",location:"Tema"}, tags:["audio","bluetooth"], images:[] },
    ];

    // generate more products to reach ~60
    const extra = [] as any[];
    for (let i = 1; i <= 50; i++) {
      const category = pick(CATEGORIES, i);
      const brand = pick(BRANDS, i + 2);
      const base = 5000 + (i * 1370);
      const stock = i % 13 === 0 ? 0 : (i % 7 === 0 ? 2 : 10 + (i % 25));
      extra.push({
        sku: `GEN-${String(i).padStart(3,"0")}`,
        name: `${brand} ${category.slice(0,-1)} Model ${100+i}`,
        category,
        brand,
        description: `Fictional ${category.toLowerCase()} product for Inventra demonstration.`,
        pricePesewas: base * 10,
        stock,
        reorderLevel: 5,
        supplier: { name: i % 2 === 0 ? "TechSource Ghana" : "CompuHub", location: i % 2 === 0 ? "Accra" : "Kumasi" },
        tags: [category.toLowerCase().split(" ")[0], brand.toLowerCase()],
        images: [],
      });
    }
    const docs = [...sample, ...extra].map((p) => ({ ...p, isActive: p.stock === 0 ? (p.sku !== "GEN-013") : true, createdAt: now, updatedAt: now }));
    // make a few inactive/out of stock explicit
    for (const d of docs) { if (d.sku === "GEN-007" || d.sku === "GEN-021") d.isActive = false; }
    await products.insertMany(docs, { ordered: false });
    console.log(`Seeded ${docs.length} products.`);
  } else {
    console.log(`Products already exist (${count}); skipping product seed.`);
  }

  // seed a demo customer
  const customers = db.collection("customers");
  if ((await customers.countDocuments()) === 0) {
    await customers.insertMany([
      { name: "Ama Mensah", email: "ama.mensah@example.com", phone: "+233201234567", address: "Accra, Ghana", createdAt: new Date() },
      { name: "Kwame Boateng", email: "kwame.boateng@example.com", phone: "+233241112233", address: "Kumasi, Ghana", createdAt: new Date() },
    ]);
    console.log("Seeded customers.");
  }

  const admin = await users.findOne({ email: config.seedAdminEmail });
  if (!admin) throw new Error("Admin user missing; cannot seed historical sales.");
  await seedHistoricalSales(db, admin);

  await closeDatabase();
  console.log(`Seed complete for ${dbName}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().finally(closeDatabase);
}
