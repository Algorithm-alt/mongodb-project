import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Boxes, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { api } from "../lib/api";
import { formatDate, stockStatus, type Product } from "../lib/types";
import { Badge, Modal, Spinner, EmptyState } from "../components/ui";
import { useToast } from "../lib/toast";
import { useAuth } from "../lib/auth";

export function InventoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const canManage = user?.role === "admin" || user?.role === "inventory_manager";
  const [adjustFor, setAdjustFor] = useState<Product | null>(null);
  const [delta, setDelta] = useState("1");
  const [type, setType] = useState<"restock"|"adjustment"|"return">("restock");
  const [reason, setReason] = useState("");

  const productsQ = useQuery({ queryKey:["products","inventory"], queryFn: ()=> api<{data:Product[]; pagination:any}>("/api/v1/products?limit=100&sortBy=stock&sortDir=asc") });
  const movementsQ = useQuery({ queryKey:["movements"], queryFn: ()=> api<{data:any[]}>("/api/v1/inventory/movements?limit=20") });
  const products = productsQ.data?.data || [];
  const low = products.filter(p=>p.isActive && p.stock <= p.reorderLevel);

  const mut = useMutation({
    mutationFn: (payload:any)=> api("/api/v1/inventory/adjust", {method:"POST", body:JSON.stringify(payload)}),
    onSuccess: ()=> { toast.push({title:"Stock updated"}); setAdjustFor(null); setDelta("1"); setReason(""); qc.invalidateQueries({queryKey:["products"]}); qc.invalidateQueries({queryKey:["movements"]}); qc.invalidateQueries({queryKey:["dashboard"]}); },
    onError: (e:any)=> toast.push({title:"Adjustment failed", message:e.message, kind:"error"})
  });

  const submit = (e:React.FormEvent) => {
    e.preventDefault(); if(!adjustFor) return;
    const d = Number(delta);
    if (!Number.isInteger(d) || d === 0) return toast.push({title:"Invalid quantity", message:"Enter a non-zero whole number.", kind:"error"});
    if (!reason.trim()) return toast.push({title:"Reason required", message:"Add a short reason for the audit trail.", kind:"error"});
    const finalDelta = type === "restock" || type === "return" ? Math.abs(d) : d;
    mut.mutate({ productId: adjustFor._id, delta: finalDelta, type, reason: reason.trim() });
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Inventory</h1><p className="page-sub">Monitor stock levels, restock products, and review movement history.</p></div>
      </div>

      <div className="kpi-grid" style={{gridTemplateColumns:"repeat(3, minmax(0,1fr))"}}>
        <div className="card kpi-card"><div className="kpi-label">Tracked products</div><div className="kpi-value" style={{marginTop:10}}>{products.length}</div><div className="kpi-meta">Active catalog items loaded</div></div>
        <div className="card kpi-card"><div className="kpi-label">Low / reorder</div><div className="kpi-value" style={{marginTop:10, color:"var(--warning)"}}>{low.filter(p=>p.stock>0).length}</div><div className="kpi-meta">Need attention soon</div></div>
        <div className="card kpi-card"><div className="kpi-label">Out of stock</div><div className="kpi-value" style={{marginTop:10, color:"var(--danger)"}}>{low.filter(p=>p.stock===0).length}</div><div className="kpi-meta">Unavailable for sale</div></div>
      </div>

      <div className="panel-grid">
        <div className="card panel">
          <div className="panel-header"><div><h2 className="panel-title">Stock levels</h2><div className="panel-sub">Sorted by lowest stock first.</div></div></div>
          {productsQ.isLoading ? <div style={{padding:30, textAlign:"center"}}><Spinner dark/></div> : (
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Product</th><th>Stock</th><th>Reorder</th><th>Status</th><th style={{textAlign:"right"}}>Action</th></tr></thead>
              <tbody>
                {products.map(p=>{ const s=stockStatus(p); return (
                  <tr key={p._id}>
                    <td><div className="name-cell"><div className="product-thumb">{p.name.slice(0,1)}</div><div><div className="product-name">{p.name}</div><div className="product-meta">{p.sku}</div></div></div></td>
                    <td style={{fontWeight:700}}>{p.stock}</td>
                    <td className="muted">{p.reorderLevel}</td>
                    <td><Badge tone={s.tone}>{s.label}</Badge></td>
                    <td><div className="row-actions">{canManage && <button className="btn btn-secondary" onClick={()=>{ setAdjustFor(p); setReason(""); setDelta("1"); setType("restock"); }}><Plus size={14}/> Adjust</button>}</div></td>
                  </tr>
                );})}
                {!products.length && <tr><td colSpan={5}><EmptyState icon={<Boxes size={24}/>} title="No products" message="Products will appear here once created." /></td></tr>}
              </tbody>
            </table></div>
          )}
        </div>

        <div className="card panel">
          <div className="panel-header"><div><h2 className="panel-title">Recent movements</h2><div className="panel-sub">Latest stock changes.</div></div></div>
          <div style={{display:"grid", gap:12}}>
            {movementsQ.isLoading ? <Spinner dark/> : (movementsQ.data?.data||[]).map((m:any)=>(
              <div key={m._id} style={{display:"flex", gap:12, padding:"10px 0", borderBottom:"1px solid var(--border)"}}>
                <div style={{width:34,height:34,borderRadius:10, background:m.delta>=0?"#ECFDF5":"#FEF2F2", color:m.delta>=0?"#059669":"#DC2626", display:"flex",alignItems:"center",justifyContent:"center", flexShrink:0}}>
                  {m.delta>=0 ? <ArrowUpCircle size={16}/> : <ArrowDownCircle size={16}/>}
                </div>
                <div style={{minWidth:0, flex:1}}>
                  <div style={{fontSize:14, fontWeight:600}}>{m.name || m.sku || "Product"} <span style={{color:m.delta>=0?"#059669":"#DC2626"}}>{m.delta>0?"+":""}{m.delta}</span></div>
                  <div className="muted" style={{fontSize:12}}>{m.type} · {m.reason || "-"} · {formatDate(m.createdAt)}</div>
                </div>
              </div>
            ))}
            {!movementsQ.isLoading && !(movementsQ.data?.data||[]).length && <div className="muted">No stock movements yet.</div>}
          </div>
        </div>
      </div>

      {adjustFor && <Modal title="Adjust stock" subtitle={`${adjustFor.name} (${adjustFor.sku}) · current stock ${adjustFor.stock}`} onClose={()=>setAdjustFor(null)}>
        <form onSubmit={submit}>
          <div className="form-row">
            <div className="field"><label className="label">Type</label><select className="input" value={type} onChange={e=>setType(e.target.value as any)}><option value="restock">Restock (add)</option><option value="return">Return (add)</option><option value="adjustment">Manual adjustment (+/-)</option></select></div>
            <div className="field"><label className="label">Quantity</label><input className="input" type="number" step="1" value={delta} onChange={e=>setDelta(e.target.value)} /></div>
          </div>
          <div className="field"><label className="label">Reason *</label><input className="input" value={reason} onChange={e=>setReason(e.target.value)} placeholder="e.g. Supplier delivery received" required /></div>
          <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={()=>setAdjustFor(null)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={mut.isPending}>{mut.isPending?"Saving...":"Apply adjustment"}</button></div>
        </form>
      </Modal>}
    </div>
  );
}
