import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Trash2, Eye, Users, X } from "lucide-react";
import { api } from "../lib/api";
import { formatGhs, formatDate } from "../lib/types";
import { EmptyState, Modal, Spinner } from "../components/ui";
import { useToast } from "../lib/toast";
import { useAuth } from "../lib/auth";

type Customer = { _id: string; name: string; email?: string | null; phone?: string | null; address?: string | null; notes?: string | null; createdAt: string };
type CustomerForm = { name: string; email: string; phone: string; address: string; notes: string };

const emptyForm: CustomerForm = { name: "", email: "", phone: "", address: "", notes: "" };

export function CustomersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "inventory_manager" || user?.role === "sales_officer";
  const canDelete = user?.role === "admin";

  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<CustomerForm>(emptyForm);
  const [viewing, setViewing] = useState<Customer | null>(null);
  const [confirmDel, setConfirmDel] = useState<Customer | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "10" });
  if (search) params.set("search", search);
  const listQ = useQuery({ queryKey: ["customers", params.toString()], queryFn: () => api<{ data: Customer[]; pagination: any }>(`/api/v1/customers?${params.toString()}`) });
  const detailQ = useQuery({
    queryKey: ["customer", viewing?._id],
    queryFn: () => api<{ data: { customer: Customer; stats: any; purchaseHistory: any[] } }>(`/api/v1/customers/${viewing!._id}`),
    enabled: !!viewing,
  });

  const saveMut = useMutation({
    mutationFn: (payload: CustomerForm) => {
      const body = JSON.stringify({ ...payload, email: payload.email || undefined, phone: payload.phone || undefined, address: payload.address || undefined, notes: payload.notes || undefined });
      return editing ? api(`/api/v1/customers/${editing._id}`, { method: "PATCH", body }) : api("/api/v1/customers", { method: "POST", body });
    },
    onSuccess: () => { toast.push({ title: editing ? "Customer updated" : "Customer added" }); qc.invalidateQueries({ queryKey: ["customers"] }); closeForm(); },
    onError: (e: any) => toast.push({ title: "Save failed", message: e.message, kind: "error" }),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => api(`/api/v1/customers/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.push({ title: "Customer deleted" }); qc.invalidateQueries({ queryKey: ["customers"] }); setConfirmDel(null); },
    onError: (e: any) => toast.push({ title: "Delete failed", message: e.message, kind: "error" }),
  });

  const items = listQ.data?.data || [];
  const pg = listQ.data?.pagination;

  function openCreate() { setForm(emptyForm); setEditing(null); setCreating(true); }
  function openEdit(c: Customer) { setForm({ name: c.name, email: c.email || "", phone: c.phone || "", address: c.address || "", notes: c.notes || "" }); setEditing(c); setCreating(true); }
  function closeForm() { setCreating(false); setEditing(null); setForm(emptyForm); }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return toast.push({ title: "Name required", message: "Enter the customer's name.", kind: "error" });
    saveMut.mutate({ ...form, name: form.name.trim() });
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Customers</h1><p className="page-sub">Manage customer records and review their purchase history.</p></div>
        <div className="page-actions">{canManage && <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> Add customer</button>}</div>
      </div>

      <div className="card panel">
        <div className="toolbar">
          <div className="toolbar-left" style={{ flex: 1 }}>
            <div className="search-wrap" style={{ width: "min(340px,100%)" }}>
              <Search />
              <input className="input search-input" placeholder="Search name, email, phone..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setSearch(q); setPage(1); } }} />
            </div>
            <button className="btn btn-secondary" onClick={() => { setSearch(q); setPage(1); }}>Apply</button>
            {(q || search) && <button className="btn btn-ghost" onClick={() => { setQ(""); setSearch(""); setPage(1); }}><X size={16} /> Clear</button>}
          </div>
        </div>

        {listQ.error ? <div style={{ padding: 20, color: "var(--danger)" }}>{(listQ.error as any).message}</div> : listQ.isLoading ? <div style={{ padding: 40, textAlign: "center" }}><Spinner dark /></div> : items.length === 0 ? (
          <EmptyState icon={<Users size={24} />} title="No customers yet" message="Add your first customer to start tracking purchases." action={canManage ? <button className="btn btn-primary" onClick={openCreate}>Add customer</button> : undefined} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Address</th><th>Added</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c._id}>
                      <td><div className="name-cell"><div className="product-thumb">{c.name.slice(0, 1)}</div><div><div className="product-name">{c.name}</div></div></div></td>
                      <td className="muted">{c.email || "-"}</td>
                      <td className="muted">{c.phone || "-"}</td>
                      <td className="muted">{c.address || "-"}</td>
                      <td className="muted">{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td><div className="row-actions">
                        <button className="icon-btn" title="View" onClick={() => setViewing(c)}><Eye size={16} /></button>
                        {canManage && <button className="icon-btn" title="Edit" onClick={() => openEdit(c)}><Pencil size={16} /></button>}
                        {canDelete && <button className="icon-btn" title="Delete" onClick={() => setConfirmDel(c)} style={{ color: "var(--danger)" }}><Trash2 size={16} /></button>}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <div className="muted" style={{ fontSize: 13 }}>Showing {items.length} of {pg?.total || 0} customers</div>
              <div className="pagination">
                <button className="page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                <span className="muted" style={{ fontSize: 13, padding: "0 8px" }}>Page {page} / {pg?.totalPages || 1}</span>
                <button className="page-btn" disabled={page >= (pg?.totalPages || 1)} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {creating && (
        <Modal title={editing ? "Edit customer" : "Add customer"} subtitle={editing ? editing.name : "Create a new customer record"} onClose={closeForm}>
          <form onSubmit={submit}>
            <div className="field"><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="form-row">
              <div className="field"><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="field"><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="field"><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="field"><label className="label">Notes</label><textarea className="input" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={closeForm}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saveMut.isPending}>{saveMut.isPending ? "Saving..." : "Save customer"}</button>
            </div>
          </form>
        </Modal>
      )}

      {viewing && (
        <Modal title={viewing.name} subtitle={viewing.email || viewing.phone || "Customer details"} onClose={() => setViewing(null)} wide>
          {detailQ.isLoading ? <div style={{ padding: 24, textAlign: "center" }}><Spinner dark /></div> : (
            <>
              {detailQ.data && (
                <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))", marginBottom: 16 }}>
                  <div className="kpi-card"><div className="kpi-label">Orders</div><div className="kpi-value" style={{ marginTop: 8 }}>{detailQ.data.data.stats.orders}</div></div>
                  <div className="kpi-card"><div className="kpi-label">Units bought</div><div className="kpi-value" style={{ marginTop: 8 }}>{detailQ.data.data.stats.units}</div></div>
                  <div className="kpi-card"><div className="kpi-label">Total spent</div><div className="kpi-value" style={{ marginTop: 8, fontSize: 20 }}>{formatGhs(detailQ.data.data.stats.totalSpentPesewas)}</div></div>
                </div>
              )}
              <h4 style={{ margin: "8px 0" }}>Purchase history</h4>
              <div className="table-wrap">
                <table className="table" style={{ minWidth: 560 }}>
                  <thead><tr><th>Transaction</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {(detailQ.data?.data.purchaseHistory || []).map((s: any) => (
                      <tr key={s._id}>
                        <td>{s.transactionId}</td>
                        <td className="muted">{formatDate(s.createdAt)}</td>
                        <td className="muted">{s.items?.length || 0}</td>
                        <td>{formatGhs(s.totalPesewas)}</td>
                        <td className="muted">{s.status}</td>
                      </tr>
                    ))}
                    {detailQ.data && detailQ.data.data.purchaseHistory.length === 0 && <tr><td colSpan={5} className="muted" style={{ padding: 16 }}>No purchase history for this customer.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setViewing(null)}>Close</button></div>
        </Modal>
      )}

      {confirmDel && (
        <Modal title="Delete customer" subtitle="This permanently removes the customer record." onClose={() => setConfirmDel(null)}>
          <p style={{ margin: 0, color: "var(--muted)" }}>Delete <strong style={{ color: "var(--foreground)" }}>{confirmDel.name}</strong>? Sales history is preserved.</p>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setConfirmDel(null)}>Cancel</button>
            <button className="btn btn-danger" disabled={delMut.isPending} onClick={() => delMut.mutate(confirmDel._id)}>{delMut.isPending ? "Deleting..." : "Delete customer"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
