import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { connectToDatabase, closeDatabase } from "../database/mongo.js";
import { ensureCollectionsAndIndexes } from "../database/init.js";
import { assertAllowedDbName, config } from "../config/env.js";

function banner(title: string) { console.log("\n" + "=".repeat(80)); console.log(title); console.log("=".repeat(80)); }

async function main() {
  assertAllowedDbName(config.mongoDbName);
  if (process.env.DEMO_DB_NAME && process.env.DEMO_DB_NAME !== config.mongoDbName) throw new Error("Set MONGODB_DB_NAME to the intended demo database");
  const db = await connectToDatabase();
  if (db.databaseName !== "inventra_db") await ensureCollectionsAndIndexes(db);
  console.log("Demo DB:", db.databaseName);

  const products = db.collection("products");
  const sales = db.collection("sales");
  const demoTag = `demo-${randomUUID()}`;
  try {

  banner("INSERT: insertOne / insertMany");
  const one = await products.insertOne({ sku:`DEMO-ONE-${Date.now()}`, name:"Demo One", category:"Accessories", brand:"DemoBrand", description:"demo", pricePesewas:12345, stock:10, reorderLevel:2, supplier:{name:"Demo Supplier",location:"Accra"}, tags:["demo",demoTag], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() });
  console.log("insertOne insertedId:", String(one.insertedId));
  const many = await products.insertMany([
    { sku:`DEMO-MANY-1-${Date.now()}`, name:"Demo Many 1", category:"Accessories", brand:"DemoBrand", description:"demo", pricePesewas:5000, stock:5, reorderLevel:1, supplier:{name:"Demo Supplier",location:"Accra"}, tags:["demo",demoTag], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() },
    { sku:`DEMO-MANY-2-${Date.now()}`, name:"Demo Many 2", category:"Accessories", brand:"DemoBrand", description:"demo", pricePesewas:7000, stock:1, reorderLevel:3, supplier:{name:"Demo Supplier",location:"Kumasi"}, tags:["demo",demoTag], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() },
  ]);
  console.log("insertMany count:", many.insertedCount);

  banner("FIND / FINDONE / PROJECTION / SORT / LIMIT");
  console.log(await products.findOne({ _id: one.insertedId }, { projection: { name:1, sku:1, pricePesewas:1, _id:0 } }));
  console.log(await products.find({ tags: demoTag }, { projection: { sku:1, name:1, pricePesewas:1, stock:1, _id:0 } }).sort({ pricePesewas: -1 }).limit(5).toArray());

  banner("OPERATORS / COMPLEX QUERY / REGEX (safe escaped)");
  const rx = new RegExp("demo", "i");
  const complex = await products.find({
    $and: [
      { isActive: true },
      { pricePesewas: { $gte: 1000, $lte: 20000 } },
      { stock: { $gt: 0 } },
      { category: { $in: ["Accessories","Laptops"] } },
      { brand: { $nin: ["Nope"] } },
      { tags: { $all: ["demo", demoTag] } },
      { "supplier.location": { $eq: "Accra" } },
      { stock: { $ne: 1 } },
      { pricePesewas: { $not: { $lt: 5000 } } },
      { $nor: [{ isActive: false }, { stock: 0 }] },
      { $or: [{ name: { $regex: rx } }, { sku: { $regex: rx } }] },
    ]
  }, { projection:{sku:1,name:1,pricePesewas:1,stock:1,_id:0} }).limit(5).toArray();
  console.log(complex);
  assert.equal(complex.length, 2);
  const [prices] = await products.aggregate([
    { $match: { tags: demoTag } },
    { $group: { _id: null, min: { $min: "$pricePesewas" }, max: { $max: "$pricePesewas" }, average: { $avg: "$pricePesewas" } } },
  ]).toArray();
  assert.deepEqual([prices.min, prices.max, prices.average], [5000, 12345, 8115]);
  console.log("Prices (pesewas)", prices);

  banner("UPDATE: updateOne/updateMany + $set/$inc/$mul/$unset/$push/$pull/$addToSet");
  console.log(await products.updateOne({ _id: one.insertedId }, { $set: { description: "updated demo" }, $inc: { stock: 2 }, $addToSet: { tags: "updated" } }));
  console.log(await products.updateOne({ _id: one.insertedId }, { $addToSet: { tags: "demo" } }));
  console.log(await products.updateMany({ tags: demoTag }, { $mul: { pricePesewas: 2 } }));
  const tagged = db.collection<{ tags: string[]; review?: boolean }>("products");
  await tagged.updateOne({ _id: one.insertedId }, { $set: { review: true }, $push: { tags: "reviewed" } });
  console.log(await tagged.updateOne({ _id: one.insertedId }, { $unset: { review: "" }, $pull: { tags: "updated" } }));
  console.log(await products.findOne({ _id: one.insertedId }, { projection:{sku:1,stock:1,tags:1,description:1,_id:0} }));

  banner("REPLACE ONE");
  const replacement = { sku:`DEMO-ONE-${Date.now()}`, name:"Demo One Replaced", category:"Accessories", brand:"DemoBrand", description:"replaced", pricePesewas:15000, stock:12, reorderLevel:2, supplier:{name:"Demo Supplier",location:"Accra"}, tags:["demo",demoTag,"replaced"], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() };
  console.log(await products.replaceOne({ _id: one.insertedId }, replacement));

  banner("AGGREGATION: match/group/project/sort/limit/lookup/unwind/accumulators");
  const pipeline = [
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    { $group: { _id: "$items.category", revenuePesewas: { $sum: "$items.lineTotalPesewas" }, units: { $sum: "$items.quantity" }, avgLinePesewas: { $avg: "$items.lineTotalPesewas" }, orders: { $addToSet: "$_id" } } },
    { $project: { category: "$_id", _id: 0, revenuePesewas:1, units:1, avgLinePesewas:{ $round:["$avgLinePesewas",0] }, orders:{ $size:"$orders" } } },
    { $sort: { revenuePesewas: -1 } },
    { $limit: 5 }
  ];
  console.log(await sales.aggregate(pipeline).toArray());

  banner("BULK WRITE (ordered)");
  const ordered = await products.bulkWrite([
    { insertOne: { document: { sku:`BULK-O-${Date.now()}`, name:"Bulk Ordered", category:"Accessories", brand:"DemoBrand", description:"bulk", pricePesewas:1111, stock:3, reorderLevel:1, supplier:{name:"Bulk",location:"Accra"}, tags:["demo",demoTag,"bulk"], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() } } },
    { updateOne: { filter: { tags: demoTag, name:"Demo Many 1" }, update: { $inc: { stock: 1 } } } },
  ], { ordered: true });
  console.log({ insertedCount: ordered.insertedCount, modifiedCount: ordered.modifiedCount });

  banner("BULK WRITE (unordered) with duplicate error tolerated");
  const dupSku = `BULK-DUP-${Date.now()}`;
  await products.insertOne({ sku:dupSku, name:"Dup Base", category:"Accessories", brand:"DemoBrand", description:"dup", pricePesewas:1000, stock:1, reorderLevel:1, supplier:{name:"Bulk",location:"Accra"}, tags:["demo",demoTag], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() });
  try {
    const unordered = await products.bulkWrite([
      { insertOne: { document: { sku:dupSku, name:"Dup Conflict", category:"Accessories", brand:"DemoBrand", description:"dup", pricePesewas:1000, stock:1, reorderLevel:1, supplier:{name:"Bulk",location:"Accra"}, tags:["demo",demoTag], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() } } },
      { insertOne: { document: { sku:`BULK-U-${Date.now()}`, name:"Bulk Unordered OK", category:"Accessories", brand:"DemoBrand", description:"bulk", pricePesewas:2222, stock:4, reorderLevel:1, supplier:{name:"Bulk",location:"Accra"}, tags:["demo",demoTag,"bulk"], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() } } },
    ], { ordered: false });
    console.log({ insertedCount: unordered.insertedCount });
  } catch (e:any) {
    assert.equal(e.code, 11000);
    assert.equal(e.result.insertedCount, 1);
    console.log("Expected duplicate", e.code, "other inserts", e.result.insertedCount);
  }

  banner("CURSOR DEMO (batchSize/hasNext/next)");
  const cursor = products.find({ tags: demoTag }, { projection:{sku:1,name:1,_id:0} }).batchSize(2);
  let n = 0;
  while (await cursor.hasNext()) {
    const doc = await cursor.next();
    n++; console.log("cursor doc", n, doc);
    if (n >= 5) break;
  }
  await cursor.close();

  banner("DELETE: deleteOne/deleteMany (cleanup demo docs only)");
  assert.equal((await products.deleteOne({ _id: one.insertedId, tags: demoTag })).deletedCount, 1);
  assert.equal((await products.bulkWrite([{ deleteMany: { filter: { tags: { $all: [demoTag, "bulk"] } } } }])).deletedCount, 2);
  } finally {
  const delMany = await products.deleteMany({ tags: demoTag });
  console.log("deleteMany deletedCount:", delMany.deletedCount);
  // cleanup replaced doc may have different tag set? ensure by sku pattern not necessary (tagged)
  const leftover = await products.countDocuments({ tags: demoTag });
  console.log("leftover demo docs:", leftover);
  assert.equal(leftover, 0);
  }

  await closeDatabase();
  console.log("Demo complete.");
}

main().catch(async (e)=>{ console.error(e); try{await closeDatabase();}catch{} process.exit(1); });


