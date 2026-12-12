import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Trash2, UserCog, X, ShieldAlert } from "lucide-react";
import { api } from "../lib/api";
import { EmptyState, Modal, Spinner } from "../components/ui";
import { useToast } from "../lib/toast";
import { useAuth } from "../lib/auth";
import type { Role } from "../lib/types";

type ManagedUser = { _id: string; name: string; email: string; role: Role; isActive: boolean; createdAt: string };
type UserForm = { name: string; email: string; password: string; role: Role; isActive: boolean };

const empty: UserForm = { name: "", email: "", password: "", role: "viewer", isActive: true };
const roleLabel = (r: Role) => r.replace("_", " ");

export function UsersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const isAdmin = user?.role === "admin";

  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [form, setForm] = useState<UserForm>(empty);
  const [confirmDel, setConfirmDel] = useState<ManagedUser | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "10" });
  if (search) params.set("search", search);
  if (role) params.set("role", role);

  const listQ = useQuery({
    queryKey: ["users", params.toString()],
    queryFn: () => api<{ data: ManagedUser[]; pagination: any }>(`/api/v1/users?${params.toString()}`),
    enabled: isAdmin,
  });

  const saveMut = useMutation({
    mutationFn: () => {
      if (editing) {
        const body: any = { name: form.name, email: form.email, role: form.role, isActive: form.isActive };
        if (form.password) body.password = form.password;
        return api(`/api/v1/users/${editing._id}`, { method: "PATCH", body: JSON.stringify(body) });
      }
      return api("/api/v1/users", { method: "POST", body: JSON.stringify(form) });
    },
    onSuccess: () => { toast.push({ title: editing ? "User updated" : "User created" }); qc.invalidateQueries({ queryKey: ["users"] }); close(); },
    onError: (e: any) => toast.push({ title: "Save failed", message: e.message, kind: "error" }),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => api(`/api/v1/users/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.push({ title: "User deleted" }); qc.invalidateQueries({ queryKey: ["users"] }); setConfirmDel(null); },
    onError: (e: any) => toast.push({ title: "Delete failed", message: e.message, kind: "error" }),
  });

  const toggleMut = useMutation({
    mutationFn: (u: ManagedUser) => api(`/api/v1/users/${u._id}`, { method: "PATCH", body: JSON.stringify({ isActive: !u.isActive }) }),
    onSuccess: () => { toast.push({ title: "User updated" }); qc.invalidateQueries({ queryKey: ["users"] }); },
    onError: (e: any) => toast.push({ title: "Update failed", message: e.message, kind: "error" }),
  });

  function openCreate() { setEditing(null); setForm(empty); setOpen(true); }
  function openEdit(u: ManagedUser) { setEditing(u); setForm({ name: u.name, email: u.email, password: "", role: u.role, isActive: u.isActive }); setOpen(true); }
  function close() { setOpen(false); setEditing(null); setForm(empty); }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return toast.push({ title: "Missing fields", message: "Name and email are required.", kind: "error" });
    if (!editing && form.password.length < 8) return toast.push({ title: "Weak password", message: "Password must be at least 8 characters.", kind: "error" });
    saveMut.mutate();
  }

  if (!isAdmin) {
    return (
      <div>
        <div className="page-header"><div><h1 className="page-title">User Management</h1><p className="page-sub">Manage team accounts and roles.</p></div></div>
        <div className="card panel"><EmptyState icon={<ShieldAlert size={24} />} title="Admin access required" message="Only administrators can manage user accounts." /></div>
      </div>
    );
  }

  const items = listQ.data?.data || [];
  const pg = listQ.data?.pagination;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">User Management</h1><p className="page-sub">Manage team accounts and role-based access.</p></div>
        <div className="page-actions"><button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> Add user</button></div>
      </div>

      <div className="card panel">
        <div className="toolbar">
          <div className="toolbar-left" style={{ flex: 1 }}>
            <div className="search-wrap" style={{ width: "min(320px,100%)" }}>
              <Search />
              <input className="input search-input" placeholder="Search name or email..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setSearch(q); setPage(1); } }} />
            </div>
            <button className="btn btn-secondary" onClick={() => { setSearch(q); setPage(1); }}>Apply</button>
            {(q || search) && <button className="btn btn-ghost" onClick={() => { setQ(""); setSearch(""); setPage(1); }}><X size={16} /> Clear</button>}
          </div>
          <div className="toolbar-right">
            <select className="filter-select" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
              <option value="">All roles</option>
              <option value="admin">Admin</option>
              <option value="inventory_manager">Inventory Manager</option>
              <option value="sales_officer">Sales Officer</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
        </div>

        {listQ.error ? <div style={{ padding: 20, color: "var(--danger)" }}>{(listQ.error as any).message}</div> : listQ.isLoading ? <div style={{ padding: 40, textAlign: "center" }}><Spinner dark /></div> : items.length === 0 ? (
          <EmptyState icon={<UserCog size={24} />} title="No users found" message="Add a team member to get started." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
                <tbody>
                  {items.map((u) => (
                    <tr key={u._id}>
                      <td><div className="name-cell"><div className="product-thumb">{u.name.slice(0, 1)}</div><div><div className="product-name">{u.name}{u._id === (user as any).id ? " (you)" : ""}</div></div></div></td>
                      <td className="muted">{u.email}</td>
                      <td><span className="badge badge-muted">{roleLabel(u.role)}</span></td>
                      <td><span className={`badge ${u.isActive ? "badge-ok" : "badge-danger"}`}>{u.isActive ? "Active" : "Inactive"}</span></td>
                      <td className="muted">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td><div className="row-actions">
                        <button className="btn btn-secondary" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => toggleMut.mutate(u)}>{u.isActive ? "Deactivate" : "Activate"}</button>
                        <button className="icon-btn" title="Edit" onClick={() => openEdit(u)}><Pencil size={16} /></button>
                        <button className="icon-btn" title="Delete" onClick={() => setConfirmDel(u)} style={{ color: "var(--danger)" }} disabled={u._id === (user as any).id}><Trash2 size={16} /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <div className="muted" style={{ fontSize: 13 }}>Showing {items.length} of {pg?.total || 0} users</div>
              <div className="pagination">
                <button className="page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                <span className="muted" style={{ fontSize: 13, padding: "0 8px" }}>Page {page} / {pg?.totalPages || 1}</span>
                <button className="page-btn" disabled={page >= (pg?.totalPages || 1)} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {open && (
        <Modal title={editing ? "Edit user" : "Add user"} subtitle={editing ? editing.email : "Create a team account"} onClose={close}>
          <form onSubmit={submit}>
            <div className="field"><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="field"><label className="label">Email *</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="field"><label className="label">{editing ? "New password (optional)" : "Password *"}</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing ? "Leave blank to keep current" : "At least 8 characters"} /></div>
            <div className="form-row">
              <div className="field"><label className="label">Role</label><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                <option value="admin">Admin</option>
                <option value="inventory_manager">Inventory Manager</option>
                <option value="sales_officer">Sales Officer</option>
                <option value="viewer">Viewer</option>
              </select></div>
              <div className="field"><label className="label">Status</label><select className="input" value={form.isActive ? "active" : "inactive"} onChange={(e) => setForm({ ...form, isActive: e.target.value === "active" })}>
                <option value="active">Active</option><option value="inactive">Inactive</option>
              </select></div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={close}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saveMut.isPending}>{saveMut.isPending ? "Saving..." : "Save user"}</button>
            </div>
          </form>
        </Modal>
      )}

      {confirmDel && (
        <Modal title="Delete user" subtitle="This permanently removes the account." onClose={() => setConfirmDel(null)}>
          <p style={{ margin: 0, color: "var(--muted)" }}>Delete <strong style={{ color: "var(--foreground)" }}>{confirmDel.name}</strong>? Consider deactivating instead to preserve the audit trail.</p>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setConfirmDel(null)}>Cancel</button>
            <button className="btn btn-danger" disabled={delMut.isPending} onClick={() => delMut.mutate(confirmDel._id)}>{delMut.isPending ? "Deleting..." : "Delete user"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
