import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Search, Filter, X } from "lucide-react";
import { api } from "../lib/api";
import { formatDate } from "../lib/types";
import { EmptyState, Spinner } from "../components/ui";

type Log = { _id: string; action: string; actor?: { name?: string; role?: string }; entity?: { type?: string; label?: string }; details?: any; createdAt: string };

export function ActivityLogsPage() {
  const [action, setAction] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (action) params.set("action", action);
  if (type) params.set("type", type);
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const q = useQuery({
    queryKey: ["activity", params.toString()],
    queryFn: () => api<{ data: Log[]; actions: string[]; pagination: any }>(`/api/v1/activity-logs?${params.toString()}`),
  });

  const items = q.data?.data || [];
  const actions = q.data?.actions || [];
  const pg = q.data?.pagination;
  const filtered = search
    ? items.filter((l) => `${l.action} ${l.actor?.name} ${l.entity?.label}`.toLowerCase().includes(search.toLowerCase()))
    : items;

  const reset = () => { setAction(""); setType(""); setFrom(""); setTo(""); setSearch(""); setPage(1); };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Activity Logs</h1><p className="page-sub">Audit trail of significant operations across Inventra.</p></div>
      </div>

      <div className="card panel">
        <div className="toolbar">
          <div className="toolbar-left" style={{ flex: 1 }}>
            <div className="search-wrap" style={{ width: "min(300px,100%)" }}>
              <Search />
              <input className="input search-input" placeholder="Filter this page by text..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button className="btn btn-secondary" onClick={() => setPage(1)}><Filter size={16} /> Apply</button>
            {(action || type || from || to || search) && <button className="btn btn-ghost" onClick={reset}><X size={16} /> Clear</button>}
          </div>
          <div className="toolbar-right">
            <select className="filter-select" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
              <option value="">All actions</option>
              {actions.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <select className="filter-select" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="">All entities</option>
              {["product", "sale", "customer", "user", "settings"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input className="filter-select" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="From date" />
            <input className="filter-select" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="To date" />
          </div>
        </div>

        {q.error ? <div style={{ padding: 20, color: "var(--danger)" }}>{(q.error as any).status === 403 ? "You do not have permission to view activity logs." : (q.error as any).message}</div> : q.isLoading ? <div style={{ padding: 40, textAlign: "center" }}><Spinner dark /></div> : filtered.length === 0 ? (
          <EmptyState icon={<Activity size={24} />} title="No activity found" message="Actions performed in the system will appear here." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Time</th><th>Action</th><th>Actor</th><th>Entity</th><th>Details</th></tr></thead>
                <tbody>
                  {filtered.map((l) => (
                    <tr key={l._id}>
                      <td className="muted" style={{ whiteSpace: "nowrap" }}>{formatDate(l.createdAt)}</td>
                      <td><span className="badge badge-muted">{l.action}</span></td>
                      <td>{l.actor?.name || "System"} <span className="muted" style={{ fontSize: 12 }}>{l.actor?.role ? `· ${l.actor.role.replace("_", " ")}` : ""}</span></td>
                      <td className="muted">{l.entity?.type ? `${l.entity.type}${l.entity.label ? ` · ${l.entity.label}` : ""}` : "-"}</td>
                      <td className="muted" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis" }}>{l.details && Object.keys(l.details).length ? JSON.stringify(l.details) : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <div className="muted" style={{ fontSize: 13 }}>Showing {filtered.length} of {pg?.total || 0} events</div>
              <div className="pagination">
                <button className="page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                <span className="muted" style={{ fontSize: 13, padding: "0 8px" }}>Page {page} / {pg?.totalPages || 1}</span>
                <button className="page-btn" disabled={page >= (pg?.totalPages || 1)} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
