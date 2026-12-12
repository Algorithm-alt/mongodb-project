import { beforeAll, afterAll, describe, it, expect } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { ObjectId, type Db } from "mongodb";
import { createApp } from "../src/app.js";
import { connectToDatabase, closeDatabase } from "../src/database/mongo.js";
import { ensureCollectionsAndIndexes } from "../src/database/init.js";
import { assertAtlasUri, assertAllowedDbName, config } from "../src/config/env.js";
import type { Message } from "../src/services/mail.js";
import { authKey } from "../src/services/auth-limits.js";

const delivered: Message[] = [];
const app = createApp(async message => { delivered.push(message); });
let db: Db;

const PASSWORD = "Passw0rd123!";
const seedUsers = {
  admin: { name: "Test Admin", email: "admin@inventra.test", role: "admin", isActive: true },
  manager: { name: "Test Manager", email: "manager@inventra.test", role: "inventory_manager", isActive: true },
  sales: { name: "Test Sales", email: "sales@inventra.test", role: "sales_officer", isActive: true },
  viewer: { name: "Test Viewer", email: "viewer@inventra.test", role: "viewer", isActive: true },
  recovery: { name: "Test Recovery", email: "recovery@inventra.test", role: "sales_officer", isActive: true },
  inactive: { name: "Inactive User", email: "inactive@inventra.test", role: "viewer", isActive: false },
} as const;

const tokens: Record<string, string> = {};
const userIds: Record<string, string> = {};
const productIds: Record<string, string> = {};

const bearer = (key: string) => ({ Authorization: `Bearer ${tokens[key]}` });

function productDoc(over: Record<string, unknown> = {}) {
  const now = new Date();
  return {
    sku: `TST-${Math.random().toString(36).slice(2, 9).toUpperCase()}`,
    name: "Test Product",
    category: "Laptops",
    brand: "HP",
    description: "Test product description",
    pricePesewas: 10000,
    stock: 10,
    reorderLevel: 2,
    supplier: { name: "Test Supplier", location: "Accra" },
    tags: ["test"],
    images: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
    ...over,
  };
}

async function stockOf(key: string) {
  const doc: any = await db.collection("products").findOne({ _id: new ObjectId(productIds[key]) });
  return doc.stock;
}

beforeAll(async () => {
  expect(config.mongoUri).toBe("mongodb://127.0.0.1:27017");
  db = await connectToDatabase();
  if (db.databaseName !== "inventra_test_db") {
    throw new Error(`Refusing to run tests against "${db.databaseName}"`);
  }
  await db.dropDatabase();
  await ensureCollectionsAndIndexes(db);

  const now = new Date();
  for (const [key, def] of Object.entries(seedUsers)) {
    const passwordHash = await bcrypt.hash(PASSWORD, 4);
    const res = await db.collection("users").insertOne({
      name: def.name,
      email: def.email,
      passwordHash,
      role: def.role,
      isActive: def.isActive,
      createdAt: now,
      updatedAt: now,
    });
    userIds[key] = String(res.insertedId);
  }

  for (const key of ["admin", "manager", "sales", "viewer"]) {
    const def = seedUsers[key as keyof typeof seedUsers];
    const res = await request(app).post("/api/v1/auth/login").send({ email: def.email, password: PASSWORD });
    expect(res.status).toBe(200);
    tokens[key] = res.body.data.token;
  }

  const seeded = {
    base: productDoc({ sku: "TST-BASE-001", name: "Base Test Product", stock: 10, pricePesewas: 25000 }),
    oversell: productDoc({ sku: "TST-OVER-001", name: "Scarce Product", stock: 1 }),
    inactive: productDoc({ sku: "TST-INACT-001", name: "Inactive Product", isActive: false }),
    idem: productDoc({ sku: "TST-IDEM-001", name: "Idempotent Product", stock: 10 }),
  };
  const inserted = await db.collection("products").insertMany(Object.values(seeded));
  Object.keys(seeded).forEach((key, i) => { productIds[key] = String(inserted.insertedIds[i]); });
}, 90000);

afterAll(async () => {
  try { if (db?.databaseName === "inventra_test_db") await db.dropDatabase(); } finally { await closeDatabase(); }
}, 60000);

describe("safety boundaries", () => {
  it("rejects unrelated database names and unverified Atlas TLS", () => {
    expect(() => assertAllowedDbName("outside_allowlist")).toThrow();
    const uri = "mongodb+srv://example:placeholder@cluster.example.mongodb.net/inventra_db";
    expect(() => assertAtlasUri(uri)).not.toThrow();
    for (const value of ["?tls=false", "?tlsInsecure=true", "?tlsAllowInvalidCertificates=true"]) expect(() => assertAtlasUri(uri + value)).toThrow();
    expect(() => assertAtlasUri(uri.replace(".net", ".net.example.org"))).toThrow();
  });
  it("rejects nested filters and ambiguous page offsets", async () => {
    for (const query of ["category[nested]=1", "page=1.5", "limit=0", "brand=A&brand=B"]) {
      await request(app).get(`/api/v1/products?${query}`).set(bearer("admin")).expect(400);
    }
  });
  it("patches only supplied fields and routes quantity changes through Inventory", async () => {
    const path = `/api/v1/products/${productIds.inactive}`;
    const res = await request(app).patch(path).set(bearer("manager")).send({ name: "Still inactive" }).expect(200);
    expect(res.body.data).toMatchObject({ isActive: false, tags: ["test"], description: "Test product description", reorderLevel: 2 });
    await request(app).patch(path).set(bearer("manager")).send({ stock: 42 }).expect(400);
  });
});

describe("auth & RBAC", () => {
  it("rejects unauthenticated access", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("logs in and returns a token with the user payload", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: seedUsers.admin.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTypeOf("string");
    expect(res.body.data.user.role).toBe("admin");
  });

  it("rejects a wrong password", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: seedUsers.admin.email, password: "wrong-password" });
    expect(res.status).toBe(401);
  });

  it("rejects an inactive account", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: seedUsers.inactive.email, password: PASSWORD });
    expect(res.status).toBe(401);
  });

  it("forbids viewers from creating products", async () => {
    const res = await request(app).post("/api/v1/products").set(bearer("viewer")).send(productDoc());
    expect(res.status).toBe(403);
  });

  it("forbids viewers from managing users, reports and activity", async () => {
    for (const path of ["/api/v1/users", "/api/v1/reports/inventory", "/api/v1/activity-logs"]) {
      const res = await request(app).get(path).set(bearer("viewer"));
      expect(res.status, path).toBe(403);
    }
  });

  it("forbids inventory managers from deleting products", async () => {
    const res = await request(app).delete(`/api/v1/products/${productIds.base}`).set(bearer("manager"));
    expect(res.status).toBe(403);
  });
});

describe("products", () => {
  let createdId = "";

  it("creates a product", async () => {
    const res = await request(app).post("/api/v1/products").set(bearer("admin")).send(productDoc({ sku: "TST-CREATE-001", name: "Created Product" }));
    expect(res.status).toBe(201);
    expect(res.body.data.sku).toBe("TST-CREATE-001");
    createdId = String(res.body.data._id);
  });

  it("rejects a duplicate SKU", async () => {
    const res = await request(app).post("/api/v1/products").set(bearer("admin")).send(productDoc({ sku: "TST-CREATE-001" }));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_KEY");
  });

  it("rejects invalid payloads", async () => {
    const res = await request(app).post("/api/v1/products").set(bearer("admin")).send({ sku: "NO-NAME" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("fetches a product by id", async () => {
    const res = await request(app).get(`/api/v1/products/${createdId}`).set(bearer("viewer"));
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Created Product");
  });

  it("lists and searches products with pagination", async () => {
    const res = await request(app).get("/api/v1/products?search=Created&limit=5").set(bearer("viewer"));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination.total).toBeGreaterThanOrEqual(1);
  });

  it("updates a product", async () => {
    const res = await request(app).patch(`/api/v1/products/${createdId}`).set(bearer("manager")).send({ pricePesewas: 12345 });
    expect(res.status).toBe(200);
    expect(res.body.data.pricePesewas).toBe(12345);
  });

  it("deletes a product as admin", async () => {
    const del = await request(app).delete(`/api/v1/products/${createdId}`).set(bearer("admin"));
    expect(del.status).toBe(200);
    const after = await request(app).get(`/api/v1/products/${createdId}`).set(bearer("admin"));
    expect(after.status).toBe(404);
  });
});

describe("inventory adjustments", () => {
  it("restocks atomically", async () => {
    const before = await stockOf("base");
    const res = await request(app).post("/api/v1/inventory/adjust").set(bearer("manager")).send({ productId: productIds.base, delta: 5, reason: "Delivery received", type: "restock" });
    expect(res.status).toBe(201);
    expect(res.body.data.product.stock).toBe(before + 5);
  });

  it("prevents negative stock", async () => {
    const before = await stockOf("base");
    const res = await request(app).post("/api/v1/inventory/adjust").set(bearer("manager")).send({ productId: productIds.base, delta: -(before + 50), reason: "Bad adjustment" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INSUFFICIENT_STOCK");
    expect(await stockOf("base")).toBe(before);
  });

  it("rejects a zero delta", async () => {
    const res = await request(app).post("/api/v1/inventory/adjust").set(bearer("manager")).send({ productId: productIds.base, delta: 0, reason: "Noop" });
    expect(res.status).toBe(400);
  });

  it("forbids viewers from adjusting stock", async () => {
    const res = await request(app).post("/api/v1/inventory/adjust").set(bearer("viewer")).send({ productId: productIds.base, delta: 1, reason: "nope" });
    expect(res.status).toBe(403);
  });

  it("records stock movements", async () => {
    const res = await request(app).get(`/api/v1/inventory/movements?productId=${productIds.base}`).set(bearer("viewer"));
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });
});

describe("sales", () => {
  it("creates a sale and decrements stock", async () => {
    const before = await stockOf("base");
    const res = await request(app).post("/api/v1/sales").set(bearer("sales")).send({
      items: [{ productId: productIds.base, quantity: 2 }],
      paymentMethod: "cash",
      customer: { name: "Walk-in Customer" },
    });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("completed");
    expect(res.body.data.totalPesewas).toBe(50000);
    expect(await stockOf("base")).toBe(before - 2);
  });

  it("prevents overselling", async () => {
    const before = await stockOf("oversell");
    const res = await request(app).post("/api/v1/sales").set(bearer("sales")).send({ items: [{ productId: productIds.oversell, quantity: 5 }], paymentMethod: "cash" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INSUFFICIENT_STOCK");
    expect(await stockOf("oversell")).toBe(before);
  });

  it("rejects a discount above the subtotal", async () => {
    const res = await request(app).post("/api/v1/sales").set(bearer("sales")).send({
      items: [{ productId: productIds.idem, quantity: 1 }],
      paymentMethod: "cash",
      discountPesewas: 999999,
    });
    expect(res.status).toBe(400);
  });

  it("rejects sales of inactive products", async () => {
    const res = await request(app).post("/api/v1/sales").set(bearer("sales")).send({ items: [{ productId: productIds.inactive, quantity: 1 }], paymentMethod: "cash" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INACTIVE_PRODUCT");
  });

  it("forbids viewers from recording sales", async () => {
    const res = await request(app).post("/api/v1/sales").set(bearer("viewer")).send({ items: [{ productId: productIds.idem, quantity: 1 }], paymentMethod: "cash" });
    expect(res.status).toBe(403);
  });

  it("is idempotent for repeated keys", async () => {
    const key = "idem-key-0001";
    const before = await stockOf("idem");
    const first = await request(app).post("/api/v1/sales").set(bearer("sales")).send({ items: [{ productId: productIds.idem, quantity: 1 }], paymentMethod: "card", idempotencyKey: key });
    const second = await request(app).post("/api/v1/sales").set(bearer("sales")).send({ items: [{ productId: productIds.idem, quantity: 1 }], paymentMethod: "card", idempotencyKey: key });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(String(second.body.data._id)).toBe(String(first.body.data._id));
    expect(await stockOf("idem")).toBe(before - 1);
  });
});

describe("concurrency and analytics", () => {
  it("deducts once on simultaneous retries and protects product history", async () => {
    const before = await stockOf("idem");
    const sale = () => request(app).post("/api/v1/sales").set(bearer("sales")).send({ items: [{ productId: productIds.idem, quantity: 1 }], paymentMethod: "cash", idempotencyKey: "parallel-retry" });
    const [a,b] = await Promise.all([sale(), sale()]);
    expect([a.status,b.status]).toEqual([201,201]);
    expect(a.body.data.transactionId).toBe(b.body.data.transactionId);
    expect(await stockOf("idem")).toBe(before - 1);
    await request(app).delete(`/api/v1/products/${productIds.idem}`).set(bearer("admin")).expect(409);
  });
  it("allows only one simultaneous purchase of the last unit", async () => {
    const buy = () => request(app).post("/api/v1/sales").set(bearer("sales")).send({ items: [{ productId: productIds.oversell, quantity: 1 }], paymentMethod: "cash" });
    const results = await Promise.all([buy(), buy()]);
    expect(results.map(r => r.status).sort()).toEqual([201,409]);
    expect(await stockOf("oversell")).toBe(0);
  });
  it.each([7,30,90])("reconciles the %i day chart to persisted sales", async days => {
    const { body: { data } } = await request(app).get(`/api/v1/analytics/dashboard?range=${days}`).set(bearer("viewer")).expect(200);
    const stored = await db.collection("sales").find({status:"completed"}).toArray();
    expect(data.range.days).toBe(days);
    expect(data.range.revenuePesewas).toBe(stored.reduce((n,s) => n + s.totalPesewas, 0));
    expect(data.range.includesDemo).toBe(false);
    for (const key of ["orders", "units", "revenuePesewas"]) expect(data.charts.salesRange.reduce((n:number,row:any) => n+row[key],0)).toBe(data.range[key]);
    expect(data.charts.categoryDist.reduce((n:number,c:any) => n+c.count,0)).toBe(data.kpis.totalProducts);
  });
  it("protects notifications and omits restricted log details", async () => {
    await request(app).get("/api/v1/analytics/dashboard?range=8").set(bearer("viewer")).expect(400);
    await request(app).get("/api/v1/analytics/notifications").expect(401);
    const { body: { data } } = await request(app).get("/api/v1/analytics/notifications").set(bearer("viewer")).expect(200);
    expect(data.counts.total).toBeGreaterThan(0);
    expect(data.activity.length).toBeGreaterThan(0);
    for (const row of data.activity) {
      expect(row.actor).toBeUndefined(); expect(row.details).toBeUndefined(); expect(row.action).not.toMatch(/^auth/);
    }
  });
  it("paginates tied timestamps without omissions or duplicates", async () => {
    const createdAt = new Date();
    await db.collection("activityLogs").insertMany(Array.from({length:4}, () => ({ action: "cursor.test", createdAt })));
    const path = "/api/v1/activity-logs?action=cursor.test&limit=2";
    const get = (suffix:string) => request(app).get(path+suffix).set(bearer("manager"));
    const first = (await get("").expect(200)).body;
    expect(first.pagination).toMatchObject({prev:null, next:2, pageSize:2, totalPages:2});
    const second = (await get(`&cursor=${first.pagination.nextCursor}`).expect(200)).body;
    expect(second.pagination.nextCursor).toBeNull();
    expect(new Set([...first.data,...second.data].map(r=>r._id)).size).toBe(4);
    expect(second.data).toEqual((await get("&page=2")).body.data);
    await get("&cursor=invalid").expect(400);
  });
});

describe("customers", () => {
  let customerId = "";

  it("creates a customer", async () => {
    const res = await request(app).post("/api/v1/customers").set(bearer("sales")).send({ name: "Kofi Test", email: "kofi@test.local", phone: "+233200000000" });
    expect(res.status).toBe(201);
    customerId = String(res.body.data._id);
  });

  it("searches customers", async () => {
    const res = await request(app).get("/api/v1/customers?search=Kofi").set(bearer("viewer"));
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBeGreaterThanOrEqual(1);
  });

  it("returns customer detail with stats", async () => {
    const res = await request(app).get(`/api/v1/customers/${customerId}`).set(bearer("viewer"));
    expect(res.status).toBe(200);
    expect(res.body.data.stats.orders).toBeTypeOf("number");
    expect(Array.isArray(res.body.data.purchaseHistory)).toBe(true);
  });

  it("updates a customer", async () => {
    const res = await request(app).patch(`/api/v1/customers/${customerId}`).set(bearer("manager")).send({ phone: "+233244444444" });
    expect(res.status).toBe(200);
    expect(res.body.data.phone).toBe("+233244444444");
  });

  it("forbids viewers from deleting and allows admin", async () => {
    const denied = await request(app).delete(`/api/v1/customers/${customerId}`).set(bearer("viewer"));
    expect(denied.status).toBe(403);
    const ok = await request(app).delete(`/api/v1/customers/${customerId}`).set(bearer("admin"));
    expect(ok.status).toBe(200);
  });
});

describe("users", () => {
  let createdId = "";

  it("creates a user without leaking the password hash", async () => {
    const res = await request(app).post("/api/v1/users").set(bearer("admin")).send({ name: "New Officer", email: "officer@inventra.test", password: "Officer123!", role: "sales_officer" });
    expect(res.status).toBe(201);
    expect(res.body.data.passwordHash).toBeUndefined();
    createdId = String(res.body.data._id);
  });

  it("rejects duplicate emails", async () => {
    const res = await request(app).post("/api/v1/users").set(bearer("admin")).send({ name: "Dupe", email: "officer@inventra.test", password: "Officer123!", role: "viewer" });
    expect(res.status).toBe(409);
  });

  it("protects the last active admin", async () => {
    const res = await request(app).patch(`/api/v1/users/${userIds.admin}`).set(bearer("admin")).send({ isActive: false });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("LAST_ADMIN");
  });

  it("prevents deleting your own account", async () => {
    const res = await request(app).delete(`/api/v1/users/${userIds.admin}`).set(bearer("admin"));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CANNOT_DELETE_SELF");
  });

  it("deletes another user", async () => {
    const res = await request(app).delete(`/api/v1/users/${createdId}`).set(bearer("admin"));
    expect(res.status).toBe(200);
  });
});

describe("settings", () => {
  it("returns default settings", async () => {
    const res = await request(app).get("/api/v1/settings").set(bearer("viewer"));
    expect(res.status).toBe(200);
    expect(res.body.data.companyName).toBeTypeOf("string");
    expect(res.body.data.currency).toBe("GHS");
  });

  it("restricts business settings to admins", async () => {
    const res = await request(app).patch("/api/v1/settings").set(bearer("manager")).send({ companyName: "Nope" });
    expect(res.status).toBe(403);
  });

  it("updates business settings as admin", async () => {
    const res = await request(app).patch("/api/v1/settings").set(bearer("admin")).send({ companyName: "Inventra Test Co", defaultReorderLevel: 7 });
    expect(res.status).toBe(200);
    expect(res.body.data.companyName).toBe("Inventra Test Co");
    expect(res.body.data.defaultReorderLevel).toBe(7);
  });

  it("updates the current user profile", async () => {
    const res = await request(app).patch("/api/v1/settings/profile").set(bearer("manager")).send({ name: "Renamed Manager" });
    expect(res.status).toBe(200);
    const me = await request(app).get("/api/v1/auth/me").set(bearer("manager"));
    expect(me.body.data.name).toBe("Renamed Manager");
  });

  it("rejects an incorrect current password", async () => {
    const res = await request(app).post("/api/v1/settings/password").set(bearer("sales")).send({ currentPassword: "wrong", newPassword: "BrandNew123!" });
    expect(res.status).toBe(400);
  });

  it("changes the password and allows login with the new one", async () => {
    const change = await request(app).post("/api/v1/settings/password").set(bearer("sales")).send({ currentPassword: PASSWORD, newPassword: "BrandNew123!" });
    expect(change.status).toBe(200);
    const login = await request(app).post("/api/v1/auth/login").send({ email: seedUsers.sales.email, password: "BrandNew123!" });
    await request(app).get("/api/v1/auth/me").set(bearer("sales")).expect(401);
    expect(login.status).toBe(200);
  });
});

describe("reports & activity logs", () => {
  it("builds an inventory report", async () => {
    const res = await request(app).get("/api/v1/reports/inventory").set(bearer("admin"));
    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalProducts).toBeGreaterThan(0);
    expect(Array.isArray(res.body.data.byCategory)).toBe(true);
  });

  it("builds a sales report", async () => {
    const res = await request(app).get("/api/v1/reports/sales").set(bearer("admin"));
    expect(res.status).toBe(200);
    expect(res.body.data.summary.orders).toBeGreaterThanOrEqual(1);
    expect(res.body.data.topProducts.length).toBeGreaterThanOrEqual(1);
  });

  it("builds a product performance report", async () => {
    const res = await request(app).get("/api/v1/reports/product-performance").set(bearer("admin"));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("builds a stock movement report", async () => {
    const res = await request(app).get("/api/v1/reports/stock-movements").set(bearer("admin"));
    expect(res.status).toBe(200);
    expect(res.body.data.summary.movements).toBeGreaterThan(0);
  });

  it("exports inventory CSV", async () => {
    const res = await request(app).get("/api/v1/reports/export?type=inventory").set(bearer("admin"));
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.text.split("\n")[0]).toContain("SKU,Name,Category");
  });

  it("lists activity logs and distinct actions", async () => {
    const res = await request(app).get("/api/v1/activity-logs?limit=50").set(bearer("admin"));
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBeGreaterThan(0);
    expect(res.body.actions.length).toBeGreaterThan(0);
  });

  it("filters activity logs by action", async () => {
    const res = await request(app).get("/api/v1/activity-logs?action=product.created").set(bearer("admin"));
    expect(res.status).toBe(200);
    expect(res.body.data.every((l: any) => l.action === "product.created")).toBe(true);
  });
});

describe("password recovery", () => {
  it("blocks a login account and IP after five consecutive failures for 15 minutes", async () => {
    await db.collection("authLimits").deleteMany({});
    for (let attempt=0; attempt<5; attempt++) {
      const result = await request(app).post("/api/v1/auth/login")
        .set("X-Forwarded-For","203.0.113.50")
        .send({email:seedUsers.recovery.email,password:"WrongPassword123!"});
      expect([401,429]).toContain(result.status);
    }
    const blocked = await request(app).post("/api/v1/auth/login")
      .set("X-Forwarded-For","203.0.113.50")
      .send({email:seedUsers.recovery.email,password:PASSWORD});
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
  });

  it("returns comparable generic responses and sends no code for an unregistered email", async () => {
    delivered.length = 0;
    const registered = await request(app).post("/api/v1/auth/forgot-password").send({email:seedUsers.recovery.email});
    const unregistered = await request(app).post("/api/v1/auth/forgot-password").send({email:"missing@inventra.test"});
    expect(registered.status).toBe(202);
    expect(unregistered.status).toBe(202);
    expect(registered.body.data.message).toBe(unregistered.body.data.message);
    expect(Object.keys(registered.body.data).sort()).toEqual(Object.keys(unregistered.body.data).sort());
    expect(delivered.filter(message=>message.to===seedUsers.recovery.email)).toHaveLength(1);
    expect(delivered.filter(message=>message.to==="missing@inventra.test")).toHaveLength(0);
  });

  it("enforces the 60-second resend cooldown", async () => {
    await db.collection("authLimits").deleteMany({});
    const issued = await request(app).post("/api/v1/auth/forgot-password").send({email:seedUsers.recovery.email});
    expect(issued.status).toBe(202);
    const resend = await request(app).post("/api/v1/auth/resend-reset-code").send({email:seedUsers.recovery.email});
    expect(resend.status).toBe(429);
    await db.collection("authLimits").updateOne(
      {_id:authKey("recovery.issue",userIds.recovery)},
      {$set:{hits:[new Date(Date.now()-61_000)]}},
    );
    const allowed = await request(app).post("/api/v1/auth/resend-reset-code").send({email:seedUsers.recovery.email});
    expect(allowed.status).toBe(202);
    expect(allowed.body.data.challengeId).not.toBe(issued.body.data.challengeId);
  });

  it("limits reset-code issuance to five per account per hour", async () => {
    await db.collection("authLimits").deleteMany({});
    await request(app).post("/api/v1/auth/forgot-password").send({email:seedUsers.recovery.email}).expect(202);
    await db.collection("authLimits").updateOne(
      {_id:authKey("recovery.issue",userIds.recovery)},
      {$set:{hits:Array.from({length:5},(_,index)=>new Date(Date.now()-61_000-index*1000))}},
    );
    const limited = await request(app).post("/api/v1/auth/resend-reset-code").send({email:seedUsers.recovery.email});
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMITED");
  });

  it("rejects a challenge after its 15-minute expiry", async () => {
    await db.collection("authLimits").deleteMany({});
    delivered.length = 0;
    const issued = await request(app).post("/api/v1/auth/forgot-password").send({email:seedUsers.recovery.email});
    const challengeId = issued.body.data.challengeId as string;
    const mail = delivered.filter(message=>message.to===seedUsers.recovery.email).at(-1)!;
    const code = mail.text.match(/\b\d{6}\b/)![0];
    await db.collection("passwordRecovery").updateOne({_id:challengeId},{$set:{expiresAt:new Date(Date.now()-1000)}});
    const result = await request(app).post("/api/v1/auth/verify-reset-code").send({
      email:seedUsers.recovery.email, challengeId, code,
    });
    expect(result.status).toBe(400);
    expect(result.body.error.code).toBe("INVALID_CODE");
  });

  it("invalidates the previous OTP and reset grant when replacement code is issued", async () => {
    await db.collection("authLimits").deleteMany({});
    delivered.length = 0;
    const first = await request(app).post("/api/v1/auth/forgot-password").send({email:seedUsers.recovery.email});
    const firstChallenge = first.body.data.challengeId as string;
    const firstMail = delivered.find(message=>message.to===seedUsers.recovery.email)!;
    const firstCode = firstMail.text.match(/\b\d{6}\b/)![0];

    await db.collection("authLimits").deleteMany({});
    const second = await request(app).post("/api/v1/auth/resend-reset-code").send({email:seedUsers.recovery.email});
    const secondChallenge = second.body.data.challengeId as string;
    expect(secondChallenge).not.toBe(firstChallenge);
    const secondMail = delivered.filter(message=>message.to===seedUsers.recovery.email).at(-1)!;
    const secondCode = secondMail.text.match(/\b\d{6}\b/)![0];

    const old = await request(app).post("/api/v1/auth/verify-reset-code").send({
      email:seedUsers.recovery.email, challengeId:firstChallenge, code:firstCode,
    });
    expect(old.status).toBe(400);
    expect(old.body.error.code).toBe("INVALID_CODE");
    const current = await request(app).post("/api/v1/auth/verify-reset-code").send({
      email:seedUsers.recovery.email, challengeId:secondChallenge, code:secondCode,
    });
    expect(current.status).toBe(200);
  });

  it("locks a challenge after five incorrect OTP attempts", async () => {
    await db.collection("authLimits").deleteMany({});
    delivered.length = 0;
    const issued = await request(app).post("/api/v1/auth/forgot-password").send({email:seedUsers.recovery.email});
    const challengeId = issued.body.data.challengeId as string;
    for (let attempt=0; attempt<5; attempt++) {
      const result = await request(app).post("/api/v1/auth/verify-reset-code").send({
        email:seedUsers.recovery.email, challengeId, code:"000000",
      });
      expect([400,429]).toContain(result.status);
    }
    const locked = await request(app).post("/api/v1/auth/verify-reset-code").send({
      email:seedUsers.recovery.email, challengeId, code:"123456",
    });
    expect([400,429]).toContain(locked.status);
  });

  it("uses a reset grant once and invalidates existing sessions", async () => {
    await db.collection("authLimits").deleteMany({});
    delivered.length = 0;
    const login = await request(app).post("/api/v1/auth/login").send({email:seedUsers.recovery.email,password:PASSWORD});
    expect(login.status).toBe(200);
    const oldToken = login.body.data.token as string;

    const issued = await request(app).post("/api/v1/auth/forgot-password").send({email:seedUsers.recovery.email});
    const challengeId = issued.body.data.challengeId as string;
    const mail = delivered.filter(message=>message.to===seedUsers.recovery.email).at(-1)!;
    const code = mail.text.match(/\b\d{6}\b/)![0];
    const verified = await request(app).post("/api/v1/auth/verify-reset-code").send({
      email:seedUsers.recovery.email, challengeId, code,
    });
    expect(verified.status).toBe(200);
    const resetToken = verified.body.data.resetToken as string;
    const resetPayload = {
      email:seedUsers.recovery.email, challengeId, resetToken, newPassword:"RecoveryNew123!", confirmPassword:"RecoveryNew123!",
    };
    const concurrent = await Promise.all([
      request(app).post("/api/v1/auth/reset-password").send(resetPayload),
      request(app).post("/api/v1/auth/reset-password").send(resetPayload),
    ]);
    expect(concurrent.filter(result=>result.status===200)).toHaveLength(1);
    expect(concurrent.filter(result=>result.status===400).length).toBeGreaterThanOrEqual(1);
    const replay = await request(app).post("/api/v1/auth/reset-password").send({
      email:seedUsers.recovery.email, challengeId, resetToken, newPassword:"AnotherPass123!", confirmPassword:"AnotherPass123!",
    });
    expect(replay.status).toBe(400);
    expect(replay.body.error.code).toBe("INVALID_RESET");
    await request(app).get("/api/v1/auth/me").set("Authorization",`Bearer ${oldToken}`).expect(401);
  });
});
