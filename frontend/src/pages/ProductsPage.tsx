import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, Eye, Package, Filter, X } from "lucide-react";
import { api } from "../lib/api";
import { formatGhs, stockStatus, CATEGORIES, type Product } from "../lib/types";
import { Badge, EmptyState, Modal, Spinner } from "../components/ui";
import { useToast } from "../lib/toast";
import { useAuth } from "../lib/auth";

export function ProductsPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get("search") || "");
  useEffect(() => { setQ(sp.get("search") || ""); }, [sp]);
  const page = Number(sp.get("page") || "1");
  const category = sp.get("category") || "";
  const status = sp.get("status") || "";
  const sortBy = sp.get("sortBy") || "createdAt";
  const sortDir = sp.get("sortDir") || "desc";
  const [preview, setPreview] = useState<Product | null>(null);
  const [confirmDel, setConfirmDel] = useState<Product | null>(null);

  const params = new URLSearchParams();
  params.set("page", String(page)); params.set("limit", "10");
  if (sp.get("search")) params.set("search", sp.get("search")!);
  if (category) params.set("category", category);
  if (status) params.set("status", status);
  params.set("sortBy", sortBy); params.set("sortDir", sortDir);

  const { data, isLoading, error } = useQuery({ queryKey:["products", params.toString()], queryFn: ()=> api<{data:Product[]; pagination:any}>(`/api/v1/products?${params.toString()}`) });
  const items = data?.data || [];
  const pg = data?.pagination;

  const del = useMutation({
    mutationFn: (id:string)=> api(`/api/v1/products/${id}`, { method:"DELETE" }),
    onSuccess: ()=> { toast.push({title:"Product deleted"}); qc.invalidateQueries({queryKey:["products"]}); qc.invalidateQueries({queryKey:["dashboard"]}); setConfirmDel(null); },
    onError: (e:any)=> toast.push({title:"Delete failed", message:e.message, kind:"error"})
  });

  const updateParam = (k:string,v:string) => { const n = new URLSearchParams(sp); if(v) n.set(k,v); else n.delete(k); if(k!=="page") n.set("page","1"); setSp(n); };
  const canManage = user?.role === "admin" || user?.role === "inventory_manager";
  const canDelete = user?.role === "admin";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-sub">Manage your catalog, pricing, and stock levels.</p>
        </div>
        <div className="page-actions">
          {canManage && <button className="btn btn-primary" onClick={()=>nav("/products/new")}><Plus size={16}/> Add product</button>}
        </div>
      </div>

      <div className="card panel" style={{marginBottom:20}}>
        <div className="toolbar">
          <div className="toolbar-left" style={{flex:1}}>
            <div className="search-wrap" style={{width:"min(340px,100%)"}}>
              <Search />
              <input className="input search-input" placeholder="Search by name, SKU, brand..." value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{ if(e.key==="Enter") updateParam("search", q); }} />
            </div>
            <button className="btn btn-secondary" onClick={()=>updateParam("search", q)}><Filter size={16}/> Apply</button>
            {(q||category||status) && <button className="btn btn-ghost" onClick={()=>{ setQ(""); setSp(new URLSearchParams()); }}><X size={16}/> Clear</button>}
          </div>
          <div className="toolbar-right">
            <select aria-label="Category" className="filter-select" value={category} onChange={e=>updateParam("category", e.target.value)}>
              <option value="">All categories</option>
              {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select aria-label="Stock status" className="filter-select" value={status} onChange={e=>updateParam("status", e.target.value)}>
              <option value="">All statuses</option>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Low stock</option>
              <option value="out_of_stock">Out of stock</option>
              <option value="inactive">Inactive</option>
            </select>
            <select aria-label="Sort products" className="filter-select" value={`${sortBy}:${sortDir}`} onChange={e=>{ const [sb,sd]=e.target.value.split(":"); const n=new URLSearchParams(sp); n.set("sortBy",sb); n.set("sortDir",sd); n.set("page","1"); setSp(n); }}>
              <option value="createdAt:desc">Newest</option>
              <option value="createdAt:asc">Oldest</option>
              <option value="name:asc">Name A-Z</option>
              <option value="name:desc">Name Z-A</option>
              <option value="pricePesewas:asc">Price low-high</option>
              <option value="pricePesewas:desc">Price high-low</option>
              <option value="stock:asc">Stock low-high</option>
            </select>
          </div>
        </div>

        {error ? <div style={{padding:20, color:"var(--danger)"}}>{(error as any).message}</div> : isLoading ? <div style={{padding:40, textAlign:"center"}}><Spinner dark /></div> : items.length === 0 ? (
          <EmptyState icon={<Package size={24}/>} title="No products found" message="Try adjusting filters or add a new product to your catalog." action={canManage ? <button className="btn btn-primary" onClick={()=>nav("/products/new")}>Add product</button> : undefined} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table product-table">
                <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Supplier</th><th style={{textAlign:"right"}}>Actions</th></tr></thead>
                <tbody>
                  {items.map(p=>{ const s=stockStatus(p); return (
                    <tr key={p._id}>
                      <td><div className="name-cell"><div className="product-thumb">{p.name.slice(0,1)}</div><div><div className="product-name">{p.name}</div><div className="product-meta">{p.sku} · {p.brand}</div></div></div></td>
                      <td className="muted">{p.category}</td>
                      <td style={{fontWeight:600}}>{formatGhs(p.pricePesewas)}</td>
                      <td>{p.stock} <span className="muted" style={{fontSize:12}}>/ {p.reorderLevel}</span></td>
                      <td><Badge tone={s.tone}>{s.label}</Badge></td>
                      <td className="muted">{p.supplier?.name || "-"}</td>
                      <td><div className="row-actions">
                        <button className="icon-btn" title="View" onClick={()=>setPreview(p)}><Eye size={16}/></button>
                        {canManage && <button className="icon-btn" title="Edit" onClick={()=>nav(`/products/${p._id}/edit`)}><Pencil size={16}/></button>}
                        {canDelete && <button className="icon-btn" title="Delete" onClick={()=>setConfirmDel(p)} style={{color:"var(--danger)"}}><Trash2 size={16}/></button>}
                      </div></td>
                    </tr>
                  );})}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <div className="muted" style={{fontSize:13}}>Showing {items.length} of {pg?.total || 0} products</div>
              <div className="pagination">
                <button className="page-btn" disabled={page<=1} onClick={()=>updateParam("page", String(page-1))}>Prev</button>
                {Array.from({length: pg?.totalPages || 1}, (_,i)=>i+1).slice(Math.max(0,page-3), Math.max(0,page-3)+5).map(n=>(
                  <button key={n} className={"page-btn"+(n===page?" active":"")} onClick={()=>updateParam("page", String(n))}>{n}</button>
                ))}
                <button className="page-btn" disabled={page>=(pg?.totalPages||1)} onClick={()=>updateParam("page", String(page+1))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {preview && <Modal title={preview.name} subtitle={`${preview.sku} · ${preview.brand}`} onClose={()=>setPreview(null)}>
        <div style={{display:"grid", gap:12, fontSize:14}}>
          <Row k="Category" v={preview.category} /><Row k="Price" v={formatGhs(preview.pricePesewas)} /><Row k="Stock" v={`${preview.stock} (reorder ${preview.reorderLevel})`} />
          <Row k="Supplier" v={`${preview.supplier?.name || "-"}${preview.supplier?.location?` · ${preview.supplier.location}`:""}`} />
          <Row k="Status" v={<Badge tone={stockStatus(preview).tone}>{stockStatus(preview).label}</Badge>} />
          <div><div className="muted" style={{fontSize:12, marginBottom:4}}>Description</div><div>{preview.description || "-"}</div></div>
          {preview.tags?.length ? <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>{preview.tags.map(t=><span key={t} className="badge badge-muted">{t}</span>)}</div> : null}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={()=>setPreview(null)}>Close</button>
          {canManage && <button className="btn btn-primary" onClick={()=>{ nav(`/products/${preview._id}/edit`); setPreview(null); }}>Edit product</button>}
        </div>
      </Modal>}

      {confirmDel && <Modal title="Delete product" subtitle="This permanently removes the product record." onClose={()=>setConfirmDel(null)}>
        <p style={{margin:0, color:"var(--text-muted)"}}>Delete <strong style={{color:"var(--text)"}}>{confirmDel.name}</strong> ({confirmDel.sku})? This action cannot be undone.</p>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={()=>setConfirmDel(null)}>Cancel</button>
          <button className="btn btn-danger" disabled={del.isPending} onClick={()=>del.mutate(confirmDel._id)}>{del.isPending?"Deleting...":"Delete product"}</button>
        </div>
      </Modal>}
    </div>
  );
}
function Row({k,v}:{k:string; v:any}){ return <div style={{display:"flex", justifyContent:"space-between", gap:16}}><span className="muted">{k}</span><span style={{fontWeight:500, textAlign:"right"}}>{v}</span></div>; }
