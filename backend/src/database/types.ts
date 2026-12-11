import { ObjectId } from "mongodb";

export type Role = "admin" | "inventory_manager" | "sales_officer" | "viewer";

export interface Supplier {
  name: string;
  location: string;
  contact?: string | null;
}

export interface Product {
  _id?: ObjectId;
  sku: string;
  name: string;
  category: string;
  brand: string;
  description: string;
  pricePesewas: number;
  stock: number;
  reorderLevel: number;
  supplier: Supplier;
  tags: string[];
  images: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SaleItem {
  productId: ObjectId;
  sku: string;
  name: string;
  category: string;
  unitPricePesewas: number;
  quantity: number;
  lineTotalPesewas: number;
}

export interface Sale {
  _id?: ObjectId;
  transactionId: string;
  items: SaleItem[];
  subtotalPesewas: number;
  discountPesewas: number;
  totalPesewas: number;
  paymentMethod: "cash" | "card" | "mobile_money" | "bank_transfer";
  status: "completed" | "pending" | "cancelled" | "refunded";
  customer?: { name: string; phone?: string; email?: string } | null;
  createdBy: { userId: ObjectId; name: string; role: Role };
  createdAt: Date;
}
