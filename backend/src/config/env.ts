import "dotenv/config";
import { randomBytes } from "node:crypto";

const ALLOWED_DB_NAMES = new Set(["inventra_db", "inventra_test_db", "inventra_benchmark_db"]);

export function assertAllowedDbName(dbName: string): string {
  if (!ALLOWED_DB_NAMES.has(dbName)) {
    throw new Error(
      `Refusing to use unauthorized database "${dbName}". Allowed: ${Array.from(ALLOWED_DB_NAMES).join(", ")}`
    );
  }
  return dbName;
}

export function assertAtlasUri(uri: string) {
  const invalid = () => new Error("Use a private Atlas SRV URI with verified TLS and inventra_db");
  let url: URL;
  try { url = new URL(uri); } catch { throw invalid(); }
  if (url.protocol !== "mongodb+srv:" || !/^[a-z0-9.-]+\.mongodb\.net$/i.test(url.hostname) || !url.username || !url.password ||
      !["", "/", "/inventra_db"].includes(url.pathname) || url.port || url.hash) throw invalid();
  for (const [key, value] of url.searchParams) {
    if (!["retrywrites", "w", "appname", "authsource", "tls"].includes(key.toLowerCase()) ||
        (key.toLowerCase() === "tls" && value !== "true")) throw invalid();
  }
}

const mongoUri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
if (mongoUri.startsWith("mongodb+srv:")) {
  assertAtlasUri(mongoUri);
  if (process.env.MONGODB_DB_NAME !== "inventra_db") throw new Error("Set MONGODB_DB_NAME=inventra_db for Atlas");
}
const secret = process.env.JWT_SECRET;
const validSecret = secret && secret.length >= 32 && !secret.startsWith("replace-");
if ((process.env.NODE_ENV === "production" || mongoUri.startsWith("mongodb+srv:")) && !validSecret) throw new Error("Set a private JWT_SECRET (at least 32 characters)");

const loginIpLimit = Number(process.env.LOGIN_IP_LIMIT || 30);
if (!Number.isSafeInteger(loginIpLimit) || loginIpLimit < 1 || loginIpLimit > 10000) throw new Error('Invalid LOGIN_IP_LIMIT');

export const config = {
  loginIpLimit,
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  mongoUri,
  mongoDbName: assertAllowedDbName(process.env.MONGODB_DB_NAME ?? "inventra_db"),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  jwtSecret: validSecret ? secret : randomBytes(32).toString("hex"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS ?? 12),
  seedAdminEmail: (process.env.SEED_ADMIN_EMAIL ?? "admin@inventra.local").trim().toLowerCase(),
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? "",
};

export const ALLOWED_DB_NAME_LIST = Array.from(ALLOWED_DB_NAMES);
