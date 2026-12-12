import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    sequence: { concurrent: false },
    testTimeout: 30000,
    hookTimeout: 60000,
    env: {
      NODE_ENV: "test",
      MONGODB_URI: "mongodb://127.0.0.1:27017",
      MONGODB_DB_NAME: "inventra_test_db",
      JWT_SECRET: "inventra-test-secret",
      JWT_EXPIRES_IN: "1h",
      BCRYPT_SALT_ROUNDS: "4",
      ALLOW_UNSAFE_STANDALONE_SALES: "true",
      SEED_ADMIN_EMAIL: "admin@inventra.test",
      SEED_ADMIN_PASSWORD: "AdminPass123!",
      PASSWORD_RESET_HMAC_SECRET: "inventra-test-password-reset-hmac-secret-32",
    },
  },
});
