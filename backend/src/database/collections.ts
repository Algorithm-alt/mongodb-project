import { getDb } from "../database/mongo.js";

export const COLLECTIONS = {
  products: "products",
  sales: "sales",
  users: "users",
  customers: "customers",
  stockMovements: "stockMovements",
  activityLogs: "activityLogs",
  sessions: "sessions",
  settings: "settings",
} as const;

export type CollectionName = typeof COLLECTIONS[keyof typeof COLLECTIONS];

export function col<T extends object = Record<string, unknown>>(name: CollectionName) {
  return getDb().collection<T>(name);
}
