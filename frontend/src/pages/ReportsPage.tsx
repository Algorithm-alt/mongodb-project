import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, BarChart3, Package, TrendingUp, ArrowLeftRight, RefreshCw } from "lucide-react";
import { getToken } from "../lib/api";
import { api } from "../lib/api";
import { formatGhs, formatDate, CATEGORIES } from "../lib/types";
import { Badge, EmptyState, Spinner } from "../components/ui";
import { useToast } from "../lib/toast";

type Tab = "inventory" | "sales" | "performance" | "movements";
const TABS: { key: Tab; label: string; icon: any }[] = [
  { key: "inventory", label: "Inventory", icon: Package },
  { key: "sales", label: "Sales", icon: TrendingUp },
  { key: "performance", label: "Product Performance", icon: BarChart3 },
  { key: "movements", label: "Stock Movements", icon: ArrowLeftRight },
];

export function ReportsPage() {
  const [tab, setTab] = useState<Tab>("inventory");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [category, setCategory] = useState("");
  const toast = useToast();
  const qc = useQueryClient();

  const range = () => {
    const p = new URLSearchParams();
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    return p;
  };

  const inventoryQ = useQuery({ queryKey: ["report-inventory"], queryFn: () => api<{ data: any }>("/api/v1/reports/inventory"), enabled: tab === "inventory" });
  const salesQ = useQuery({
    queryKey: ["report-sales", from, to, category],
    queryFn: () => { const p = range(); if (category) p.set("category", category); return api<{ data: any }>(`/api/v1/reports/sales?${p.toString()}`); },
    enabled: tab === "sales",
  });
  const perfQ = useQuery({ queryKey: ["report-performance"], queryFn: () => api<{ data: any[] }>("/api/v1/reports/product-performance?limit=50"), enabled: tab === "performance" });
  const moveQ = useQuery({
    queryKey: ["report-movements", from, to],
    queryFn: () => api<{ data: any }>(`/api/v1/reports/stock-movements?${range().toString()}`),
    enabled: tab === "movements",
  });

  async function exportCsv(type: "inventory" | "sales") {
    try {
      const p = new URLSearchParams({ type });
      if (type === "sales") { if (from) p.set("from", from); if (to) p.set("to", to); }
      const res = await fetch(`/api/v1/reports/export?${p.toString()}`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `inventra-${type}-${Date.now()}.csv`; a.click();
      URL.revokeObjectURL(url);
      toast.push({ title: `${type === "sales" ? "Sales" : "Inventory"} exported` });
    } catch (e: any) {
      toast.push({ title: "Export failed", message: e.message, kind: "error" });
    }
  }

  const activeQ = tab === "inventory" ? inventoryQ : tab === "sales" ? salesQ : tab === "performance" ? perfQ : moveQ;
  const refresh = () => qc.invalidateQueries({ queryKey: ["report-"] });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Reports</h1><p className="page-sub">Inventory valuation, sales performance, and stock movement analytics.</p></div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={refresh}><RefreshCw size={16} /> Refresh</button>
          {(tab === "inventory" || tab === "sales") && <button className="btn btn-primary" onClick={() => exportCsv(tab === "sales" ? "sales" : "inventory")}><Download size={16} /> Export CSV</button>}
        </div>
      </div>

      <div className="card panel">
        <div className="toolbar" style={{ alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {TABS.map((t) => { const Icon = t.icon; return (
              <button key={t.key} className={`btn ${tab === t.key ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab(t.key)}><Icon size={16} /> {t.label}</button>
            ); })}
          </div>
          {(tab === "sales" || tab === "movements") && (
            <div className="toolbar-right" style={{ marginLeft: "auto" }}>
              <input className="filter-select" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
              <input className="filter-select" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" />
              {tab === "sales" && <select className="filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>}
            </div>
          )}
        </div>

        {activeQ.error ? <div style={{ padding: 20, color: "var(--danger)" }}>{(activeQ.error as any).status === 403 ? "You do not have permission to view reports." : (activeQ.error as any).message}</div> : activeQ.isLoading ? <div style={{ padding: 40, textAlign: "center" }}><Spinner dark /></div> : (
          <>
            {tab === "inventory" && inventoryQ.data && <InventoryReport data={inventoryQ.data.data} />}
            {tab === "sales" && salesQ.data && <SalesReport data={salesQ.data.data} />}
            {tab === "performance" && <PerformanceReport items={perfQ.data?.data || []} />}
            {tab === "movements" && moveQ.data && <MovementReport data={moveQ.data.data} />}
          </>
        )}
      </div>
    </div>
  );
}

function Kpis({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px,1fr))", marginBottom: 20 }}>
      {items.map((i) => <div key={i.label} className="kpi-card"><div className="kpi-label">{i.label}</div><div className="kpi-value" style={{ marginTop: 8, fontSize: 22 }}>{i.value}</div></div>)}
    </div>
  );
}

function InventoryReport({ data }: { data: any }) {
  const s = data.summary;
  return (
    <div>
      <Kpis items={[
        { label: "Active products", value: String(s.totalProducts) },
        { label: "Total units", value: String(s.totalUnits) },
        { label: "Inventory value", value: formatGhs(s.inventoryValuePesewas) },
        { label: "Low stock", value: String(s.lowStock) },
        { label: "Out of stock", value: String(s.outOfStock) },
      ]} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px,1fr))", gap: 20 }}>
        <div>
          <h4 style={{ marginTop: 0 }}>Value by category</h4>
          <div className="table-wrap">
            <table className="table"><thead><tr><th>Category</th><th>Products</th><th>Units</th><th>Value</th></tr></thead>
              <tbody>{data.byCategory.map((c: any) => (
                <tr key={c.category}><td>{c.category}</td><td className="muted">{c.count}</td><td className="muted">{c.units}</td><td style={{ fontWeight: 600 }}>{formatGhs(c.valuePesewas)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
        <div>
          <h4 style={{ marginTop: 0 }}>Reorder attention</h4>
          <div className="table-wrap">
            <table className="table"><thead><tr><th>Product</th><th>Stock</th><th>Reorder</th><th>Status</th></tr></thead>
              <tbody>{data.lowStockProducts.slice(0, 15).map((p: any) => (
                <tr key={p._id}><td>{p.name}<div className="muted" style={{ fontSize: 12 }}>{p.sku}</div></td><td>{p.stock}</td><td className="muted">{p.reorderLevel}</td>
                  <td><Badge tone={p.stock <= 0 ? "danger" : "warn"}>{p.stock <= 0 ? "Out" : "Low"}</Badge></td></tr>
              ))}{data.lowStockProducts.length === 0 && <tr><td colSpan={4} className="muted" style={{ padding: 16 }}>All stock levels healthy.</td></tr>}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function SalesReport({ data }: { data: any }) {
  const s = data.summary;
  return (
    <div>
      <Kpis items={[
        { label: "Revenue", value: formatGhs(s.revenuePesewas) },
        { label: "Orders", value: String(s.orders) },
        { label: "Units sold", value: String(s.units) },
        { label: "Avg order value", value: formatGhs(s.averageOrderValuePesewas) },
        { label: "Discounts", value: formatGhs(s.discountPesewas) },
      ]} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px,1fr))", gap: 20 }}>
        <div>
          <h4 style={{ marginTop: 0 }}>Revenue by category</h4>
          <div className="table-wrap"><table className="table"><thead><tr><th>Category</th><th>Revenue</th><th>Units</th><th>Lines</th></tr></thead>
            <tbody>{data.byCategory.map((c: any) => (
              <tr key={c.category}><td>{c.category}</td><td style={{ fontWeight: 600 }}>{formatGhs(c.revenuePesewas)}</td><td className="muted">{c.units}</td><td className="muted">{c.orders}</td></tr>
            ))}{data.byCategory.length === 0 && <tr><td colSpan={4} className="muted" style={{ padding: 16 }}>No completed sales in range.</td></tr>}</tbody>
          </table></div>
        </div>
        <div>
          <h4 style={{ marginTop: 0 }}>Top products</h4>
          <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
            <tbody>{data.topProducts.map((p: any) => (
              <tr key={String(p._id)}><td>{p.name}<div className="muted" style={{ fontSize: 12 }}>{p.sku}</div></td><td>{p.unitsSold}</td><td style={{ fontWeight: 600 }}>{formatGhs(p.revenuePesewas)}</td></tr>
            ))}{data.topProducts.length === 0 && <tr><td colSpan={3} className="muted" style={{ padding: 16 }}>No sales data.</td></tr>}</tbody>
          </table></div>
        </div>
      </div>
      {data.monthly.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h4>Monthly trend</h4>
          <div className="table-wrap"><table className="table"><thead><tr><th>Month</th><th>Revenue</th><th>Orders</th></tr></thead>
            <tbody>{data.monthly.map((m: any, i: number) => (
              <tr key={i}><td>{`${m._id.y}-${String(m._id.m).padStart(2, "0")}`}</td><td>{formatGhs(m.revenuePesewas)}</td><td className="muted">{m.orders}</td></tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
    </div>
  );
}

function PerformanceReport({ items }: { items: any[] }) {
  if (items.length === 0) return <EmptyState icon={<BarChart3 size={24} />} title="No performance data" message="Add products and record sales to see performance." />;
  return (
    <div className="table-wrap">
      <table className="table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Units sold</th><th>Revenue</th><th>Stock</th></tr></thead>
        <tbody>{items.map((p: any) => (
          <tr key={String(p._id)}>
            <td>{p.name}<div className="muted" style={{ fontSize: 12 }}>{p.sku}</div></td>
            <td className="muted">{p.category}</td>
            <td>{formatGhs(p.pricePesewas)}</td>
            <td>{p.unitsSold}</td>
            <td style={{ fontWeight: 600 }}>{formatGhs(p.revenuePesewas)}</td>
            <td className="muted">{p.stock}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function MovementReport({ data }: { data: any }) {
  const s = data.summary;
  return (
    <div>
      <Kpis items={[
        { label: "Movements", value: String(s.movements) },
        { label: "Units added", value: String(s.added) },
        { label: "Units removed", value: String(s.removed) },
      ]} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px,1fr))", gap: 20 }}>
        <div>
          <h4 style={{ marginTop: 0 }}>By type</h4>
          <div className="table-wrap"><table className="table"><thead><tr><th>Type</th><th>Movements</th><th>Net delta</th></tr></thead>
            <tbody>{data.byType.map((t: any) => (
              <tr key={t.type}><td style={{ textTransform: "capitalize" }}>{String(t.type).replace(/_/g, " ")}</td><td>{t.movements}</td><td className={t.netDelta >= 0 ? "" : "muted"} style={{ color: t.netDelta >= 0 ? "var(--success)" : "var(--danger)" }}>{t.netDelta > 0 ? "+" : ""}{t.netDelta}</td></tr>
            ))}{data.byType.length === 0 && <tr><td colSpan={3} className="muted" style={{ padding: 16 }}>No movements in range.</td></tr>}</tbody>
          </table></div>
        </div>
        <div>
          <h4 style={{ marginTop: 0 }}>Recent movements</h4>
          <div className="table-wrap"><table className="table"><thead><tr><th>When</th><th>Type</th><th>Delta</th></tr></thead>
            <tbody>{data.recent.slice(0, 10).map((m: any) => (
              <tr key={String(m._id)}><td className="muted">{formatDate(m.createdAt)}</td><td style={{ textTransform: "capitalize" }}>{String(m.type).replace(/_/g, " ")}</td><td style={{ color: m.delta >= 0 ? "var(--success)" : "var(--danger)" }}>{m.delta > 0 ? "+" : ""}{m.delta}</td></tr>
            ))}{data.recent.length === 0 && <tr><td colSpan={3} className="muted" style={{ padding: 16 }}>No recent movements.</td></tr>}</tbody>
          </table></div>
        </div>
      </div>
    </div>
  );
}
