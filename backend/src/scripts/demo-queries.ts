import { ObjectId } from "mongodb";
import { connectToDatabase, closeDatabase, getDb } from "../database/mongo.js";
import { ensureCollectionsAndIndexes } from "../database/init.js";
import { assertAllowedDbName, config } from "../config/env.js";

function banner(title: string) { console.log("\n" + "=".repeat(80)); console.log(title); console.log("=".repeat(80)); }

async function main() {
  const dbName = assertAllowedDbName(process.env.DEMO_DB_NAME || config.mongoDbName);
  process.env.MONGODB_DB_NAME = dbName; // ensure guard-consistent for this run
  const db = await connectToDatabase();
  await ensureCollectionsAndIndexes(db);
  console.log("Demo DB:", db.databaseName);

  const products = db.collection("products");
  const sales = db.collection("sales");
  const demoTag = `demo-${Date.now()}`;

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
      { tags: { $all: ["demo"] } },
      { $or: [{ name: { $regex: rx } }, { sku: { $regex: rx } }] },
    ]
  }, { projection:{sku:1,name:1,pricePesewas:1,stock:1,_id:0} }).limit(5).toArray();
  console.log(complex);

  banner("UPDATE: updateOne/updateMany + $set/$inc/$mul/$unset/$push/$pull/$addToSet");
  console.log(await products.updateOne({ _id: one.insertedId }, { $set: { description: "updated demo" }, $inc: { stock: 2 }, $addToSet: { tags: "updated" } }));
  console.log(await products.updateOne({ _id: one.insertedId }, { $addToSet: { tags: "demo" } }));
  console.log(await products.updateMany({ tags: demoTag }, { $mul: { pricePesewas: 1 } }));
  console.log(await products.updateOne({ _id: one.insertedId }, { $set: { description: "demo after unset-demo" }, $pull: { tags: "updated" } }));
  console.log(await products.findOne({ _id: one.insertedId }, { projection:{sku:1,stock:1,tags:1,description:1,_id:0} }));

  banner("REPLACE ONE");
  const replacement = { sku:`DEMO-ONE-${Date.now()}`, name:"Demo One Replaced", category:"Accessories", brand:"DemoBrand", description:"replaced", pricePesewas:15000, stock:12, reorderLevel:2, supplier:{name:"Demo Supplier",location:"Accra"}, tags:["demo",demoTag,"replaced"], images:[], isActive:true, createdAt:new Date(), updatedAt:new Date() };
  console.log(await products.replaceOne({ _id: one.insertedId }, replacement));

  banner("AGGREGATION: match/group/project/sort/limit/lookup/unwind/accumulators");
  const pipeline = [
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    { $group: { _id: "$items.category", revenuePesewas: { $sum: "$items.lineTotalPesewas" }, units: { $sum: "$items.quantity" }, avgLinePesewas: { $avg: "$items.lineTotalPesewas" }, orders: { $sum: 1 } } },
    { $project: { category: "$_id", _id: 0, revenuePesewas:1, units:1, avgLinePesewas:{ $round:["$avgLinePesewas",0] }, orders:1 } },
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
    console.log("unordered bulkWrite error captured (expected duplicate):", { code: e.code, message: e.message, resultInserted: e.result?.result?.nInserted });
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
  const delMany = await products.deleteMany({ tags: demoTag });
  console.log("deleteMany deletedCount:", delMany.deletedCount);
  // cleanup replaced doc may have different tag set? ensure by sku pattern not necessary (tagged)
  const leftover = await products.countDocuments({ tags: demoTag });
  console.log("leftover demo docs:", leftover);

  await closeDatabase();
  console.log("Demo complete.");
}

main().catch(async (e)=>{ console.error(e); try{await closeDatabase();}catch{} process.exit(1); });


