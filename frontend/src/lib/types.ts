export type Role = "admin" | "inventory_manager" | "sales_officer" | "viewer";
export type User = { id: string; name: string; email: string; role: Role; isActive?: boolean };
export type Product = {
  _id: string; sku: string; name: string; category: string; brand: string; description: string;
  pricePesewas: number; stock: number; reorderLevel: number;
  supplier: { name: string; location: string; contact?: string | null };
  tags: string[]; images: string[]; isActive: boolean; createdAt: string; updatedAt: string;
};
export type Sale = { _id: string; transactionId: string; items: any[]; subtotalPesewas: number; discountPesewas: number; totalPesewas: number; paymentMethod: string; status: string; customer?: any; createdBy: any; createdAt: string; transactionMode?: string; isDemo?: boolean };
export type ApiError = { error: { code: string; message: string; details?: any } };

export function formatGhs(pesewas: number) { return `GH₵ ${(pesewas / 100).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2})}`; }
export function formatDate(iso?: string) { if(!iso) return "-"; const d=new Date(iso); return d.toLocaleString(); }
export function stockStatus(p: Pick<Product,'stock'|'reorderLevel'|'isActive'>){
  if (!p.isActive) return {label:'Inactive', tone:'muted' as const};
  if (p.stock <= 0) return {label:'Out of stock', tone:'danger' as const};
  if (p.stock <= p.reorderLevel) return {label:'Low stock', tone:'warn' as const};
  return {label:'In stock', tone:'ok' as const};
}
export const CATEGORIES = ["Laptops","Phones","Accessories","Audio","Storage","Gaming","Monitors","Printers","Networking","Components"];
