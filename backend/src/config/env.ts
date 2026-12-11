import "dotenv/config";

const ALLOWED_DB_NAMES = new Set(["inventra_db", "inventra_test_db", "inventra_benchmark_db"]);

export function assertAllowedDbName(dbName: string): string {
  if (!ALLOWED_DB_NAMES.has(dbName)) {
    throw new Error(
      `Refusing to use unauthorized database "${dbName}". Allowed: ${Array.from(ALLOWED_DB_NAMES).join(", ")}`
    );
  }
  return dbName;
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017",
  mongoDbName: assertAllowedDbName(process.env.MONGODB_DB_NAME ?? "inventra_db"),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS ?? 12),
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? "admin@inventra.local",
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!",
};

export const ALLOWED_DB_NAME_LIST = Array.from(ALLOWED_DB_NAMES);
