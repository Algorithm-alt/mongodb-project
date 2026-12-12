import { MongoClient, type Document } from "mongodb";

const ALLOWED = new Set(["inventra_db", "inventra_test_db", "inventra_benchmark_db"]);
function assertAllowed(name: string) {
  if (!ALLOWED.has(name)) throw new Error(`Refusing unauthorized db: ${name}`);
  return name;
}
function banner(t: string) { console.log("\n" + "=".repeat(80)); console.log(t); console.log("=".repeat(80)); }

function findExecStats(node: any): any | null {
  if (!node || typeof node !== "object") return null;
  if (node.executionStats) return node.executionStats;
  for (const key of Object.keys(node)) {
    const found = findExecStats(node[key]);
    if (found) return found;
  }
  return null;
}

function stageChain(node: any, depth = 0): string[] {
  if (!node || typeof node !== "object") return [];
  const lines: string[] = [];
  const stage = node.stage || node.queryPlan?.stage;
  if (stage) {
    const idx = node.indexName ? ` (${node.indexName})` : "";
    lines.push(`${"  ".repeat(depth)}- ${stage}${idx}`);
  }
  const child = node.inputStage || node.queryPlan;
  if (child) lines.push(...stageChain(child, depth + 1));
  return lines;
}

function summarize(label: string, raw: any) {
  const es = findExecStats(raw);
  const plan = raw?.queryPlanner?.winningPlan ?? raw;
  const summary = {
    label,
    nReturned: es?.nReturned ?? null,
    executionTimeMillis: es?.executionTimeMillis ?? null,
    totalKeysExamined: es?.totalKeysExamined ?? null,
    totalDocsExamined: es?.totalDocsExamined ?? null,
  };
  console.log(JSON.stringify(summary, null, 2));
  console.log("winning plan:");
  console.log(stageChain(plan).join("\n"));
  return summary;
}

async function main() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
  const dbName = assertAllowed(process.env.BENCH_DB_NAME || "inventra_benchmark_db");
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  const col = db.collection("benchmark_products");
  await col.drop().catch(() => {});

  const categories = ["Laptops", "Phones", "Accessories", "Audio", "Storage", "Gaming", "Monitors", "Printers", "Networking", "Components"];
  const brands = ["HP", "Dell", "Lenovo", "Samsung", "Apple", "Logitech", "SanDisk", "JBL", "TP-Link", "Cisco"];
  const docs: Document[] = [];
  for (let i = 0; i < 5000; i++) {
    docs.push({
      sku: `BENCH-${String(i).padStart(5, "0")}`,
      name: `Benchmark Product ${i}`,
      category: categories[i % categories.length],
      brand: brands[i % brands.length],
      pricePesewas: 1000 + ((i * 37) % 500000),
      stock: i % 30,
      reorderLevel: 5,
      isActive: i % 7 !== 0,
      tags: [categories[i % categories.length].toLowerCase()],
      createdAt: new Date(Date.now() - i * 1000),
      updatedAt: new Date(),
    });
  }
  await col.insertMany(docs);
  console.log("DB:", dbName);
  console.log("Inserted docs:", await col.countDocuments());

  const filter = { category: "Laptops", isActive: true, pricePesewas: { $gte: 1000, $lte: 400000 } };
  const sort = { pricePesewas: 1 as const };

  banner("BEFORE INDEX (collection scan)");
  const before = summarize("before", await col.find(filter).sort(sort).explain("executionStats"));

  banner("CREATE INDEXES");
  console.log(await col.createIndex({ category: 1, isActive: 1, pricePesewas: 1 }, { name: "bench_cat_active_price" }));
  console.log(await col.createIndex({ sku: 1 }, { unique: true, name: "bench_sku_unique" }));
  console.log(await col.createIndex({ name: 1 }, { name: "bench_name" }));

  banner("AFTER INDEX (index scan, sorted by index)");
  const after = summarize("after", await col.find(filter).sort(sort).explain("executionStats"));

  banner("SKU UNIQUE LOOKUP (explain)");
  summarize("sku-lookup", await col.find({ sku: "BENCH-00123" }).explain("executionStats"));

  banner("SUMMARY");
  const docReduction = before.totalDocsExamined && after.totalDocsExamined != null
    ? ((1 - after.totalDocsExamined / before.totalDocsExamined) * 100).toFixed(1)
    : null;
  console.log(JSON.stringify({
    docs: await col.countDocuments(),
    filter,
    before: { ms: before.executionTimeMillis, keysExamined: before.totalKeysExamined, docsExamined: before.totalDocsExamined, returned: before.nReturned },
    after: { ms: after.executionTimeMillis, keysExamined: after.totalKeysExamined, docsExamined: after.totalDocsExamined, returned: after.nReturned },
    docsExaminedReductionPct: docReduction,
    consistency: before.nReturned === after.nReturned ? "same result count before/after" : "MISMATCH",
    note: "Benchmark on isolated inventra_benchmark_db collection; timings vary by machine/load. Index overhead: extra storage + slower writes.",
  }, null, 2));

  await col.drop().catch(() => {});
  await client.close();
}
main().catch(async (e) => { console.error(e); process.exit(1); });
