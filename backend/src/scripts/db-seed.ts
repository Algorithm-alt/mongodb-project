import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { connectToDatabase, closeDatabase, getDb } from "../database/mongo.js";
import { ensureCollectionsAndIndexes } from "../database/init.js";
import { config, assertAllowedDbName } from "../config/env.js";

const CATEGORIES = ["Laptops","Smartphones","Desktops","Accessories","Monitors","Storage devices","Audio equipment","Networking equipment"] as const;
const BRANDS = ["HP","Dell","Lenovo","Samsung","Apple","Logitech","SanDisk","JBL","TP-Link","Cisco"] as const;

function pick<T>(arr: readonly T[], i: number) { return arr[i % arr.length]; }

async function main() {
  const dbName = assertAllowedDbName(config.mongoDbName);
  const db = await connectToDatabase();
  await ensureCollectionsAndIndexes(db);

  const users = db.collection("users");
  const existingAdmin = await users.findOne({ email: config.seedAdminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(config.seedAdminPassword, config.bcryptSaltRounds);
    await users.insertOne({
      name: "Inventra Admin",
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

  await closeDatabase();
  console.log(`Seed complete for ${dbName}.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
