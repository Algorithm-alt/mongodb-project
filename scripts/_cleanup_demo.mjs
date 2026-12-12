import { MongoClient } from "mongodb";
const ALLOWED=new Set(["inventra_db","inventra_test_db","inventra_benchmark_db"]);
const dbName=process.env.MONGODB_DB_NAME||"inventra_db"; if(!ALLOWED.has(dbName)) throw new Error("bad db");
const client=new MongoClient(process.env.MONGODB_URI||"mongodb://127.0.0.1:27017");
await client.connect(); const db=client.db(dbName);
const r=await db.collection('products').deleteMany({tags:'demo'});
console.log('deleted demo leftovers', r.deletedCount);
await client.close();
