import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save, Image as ImageIcon } from "lucide-react";
import { api } from "../lib/api";
import { CATEGORIES, formatGhs, type Product } from "../lib/types";
import { useToast } from "../lib/toast";
import { useAuth } from "../lib/auth";

const empty = { sku:"", name:"", category:"Laptops", brand:"", description:"", priceGhs:"", stock:"0", reorderLevel:"5", supplierName:"", supplierLocation:"Accra, Ghana", supplierContact:"", tags:"", imageUrl:"", isActive:true };

export function ProductFormPage({ mode }: { mode: "create"|"edit" }) {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "inventory_manager";
  const [form, setForm] = useState(empty);
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading } = useQuery({ queryKey:["product", id], queryFn: ()=> api<{data:Product}>(`/api/v1/products/${id}`), enabled: mode==="edit" && !!id });
  useEffect(()=>{ const p = data?.data; if(!p) return; setForm({
    sku:p.sku, name:p.name, category:p.category, brand:p.brand, description:p.description||"", priceGhs:(p.pricePesewas/100).toFixed(2),
    stock:String(p.stock), reorderLevel:String(p.reorderLevel), supplierName:p.supplier?.name||"", supplierLocation:p.supplier?.location||"", supplierContact:p.supplier?.contact||"",
    tags:(p.tags||[]).join(", "), imageUrl:(p.images||[])[0]||"", isActive:p.isActive,
  }); }, [data]);

  const mut = useMutation({
    mutationFn: (payload:any) => mode==="create" ? api<{data:Product}>("/api/v1/products", {method:"POST", body:JSON.stringify(payload)}) : api<{data:Product}>(`/api/v1/products/${id}`, {method:"PATCH", body:JSON.stringify(payload)}),
    onSuccess: ()=> { toast.push({title: mode==="create"?"Product created":"Product updated"}); qc.invalidateQueries({queryKey:["products"]}); qc.invalidateQueries({queryKey:["dashboard"]}); nav("/products"); },
    onError: (e:any)=> setErr(e.message || "Save failed"),
  });

  if (!canManage) return <div className="card panel">You do not have permission to manage products.</div>;
  if (mode==="edit" && isLoading) return <div className="card panel"><div className="skeleton" style={{height:300}}/></div>;

  const set = (k:string,v:any)=> setForm(f=>({ ...f, [k]:v }));
  const submit = (e:React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const pricePesewas = Math.round(Number(form.priceGhs) * 100);
    if (!form.sku.trim() || !form.name.trim() || !form.brand.trim()) return setErr("SKU, name, and brand are required.");
    if (!Number.isFinite(pricePesewas) || pricePesewas < 0) return setErr("Price must be a valid non-negative number.");
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) return setErr("Stock must be a non-negative integer.");
    if (!Number.isInteger(Number(form.reorderLevel)) || Number(form.reorderLevel) < 0) return setErr("Reorder level must be a non-negative integer.");
    if (!form.supplierName.trim() || !form.supplierLocation.trim()) return setErr("Supplier name and location are required.");
    const payload:any = {
      sku: form.sku.trim(), name: form.name.trim(), category: form.category, brand: form.brand.trim(), description: form.description.trim(),
      pricePesewas, ...(mode === "create" ? {stock: Number(form.stock)} : {}), reorderLevel: Number(form.reorderLevel),
      supplier: { name: form.supplierName.trim(), location: form.supplierLocation.trim(), contact: form.supplierContact.trim() || null },
      tags: form.tags.split(",").map(s=>s.trim()).filter(Boolean),
      images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
      isActive: form.isActive,
    };
    mut.mutate(payload);
  };

  const previewPrice = Math.round((Number(form.priceGhs)||0)*100);
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-ghost" onClick={()=>nav("/products")} style={{paddingLeft:0, marginBottom:8}}><ArrowLeft size={16}/> Back to products</button>
          <h1 className="page-title">{mode==="create"?"Add product":"Edit product"}</h1>
          <p className="page-sub">{mode==="create"?"Create a new product in your catalog.":"Update product details, pricing, and stock settings."}</p>
        </div>
      </div>

      <form onSubmit={submit} className="form-grid">
        <div>
          <div className="card form-section">
            <div className="panel-header"><div><h2 className="panel-title">Basic information</h2><div className="panel-sub">Core details used across inventory and sales.</div></div></div>
            {err && <div className="auth-error">{err}</div>}
            <div className="form-row">
              <div className="field"><label className="label">Product name *</label><input className="input" value={form.name} onChange={e=>set("name",e.target.value)} placeholder="e.g. HP Pavilion 15" required /></div>
              <div className="field"><label className="label">SKU *</label><input className="input" value={form.sku} onChange={e=>set("sku",e.target.value)} placeholder="e.g. LAP-HP-001" required /></div>
            </div>
            <div className="form-row">
              <div className="field"><label className="label">Category *</label><select className="input" value={form.category} onChange={e=>set("category",e.target.value)}>{CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
              <div className="field"><label className="label">Brand *</label><input className="input" value={form.brand} onChange={e=>set("brand",e.target.value)} placeholder="e.g. HP" required /></div>
            </div>
            <div className="field"><label className="label">Description</label><textarea className="input" style={{minHeight:110, resize:"vertical"}} value={form.description} onChange={e=>set("description",e.target.value)} placeholder="Describe the product..." /></div>
            <div className="field"><label className="label">Tags</label><input className="input" value={form.tags} onChange={e=>set("tags",e.target.value)} placeholder="laptop, office, hp (comma separated)" /><div className="help">Used for organization and search context.</div></div>
          </div>

          <div className="card form-section">
            <div className="panel-header"><div><h2 className="panel-title">Pricing & stock</h2><div className="panel-sub">Money is stored safely as integer pesewas.</div></div></div>
            <div className="form-row">
              <div className="field"><label className="label">Price (GHS) *</label><input className="input" type="number" min="0" step="0.01" value={form.priceGhs} onChange={e=>set("priceGhs",e.target.value)} placeholder="0.00" required /></div>
              <div className="field"><label className="label" htmlFor="stock">Stock quantity</label><input id="stock" className="input" type="number" min="0" step="1" readOnly={mode !== "create"} value={form.stock} onChange={e=>set("stock",e.target.value)} required />{mode !== "create" && <div className="help">Use Inventory to adjust stock with a reason.</div>}</div>
            </div>
            <div className="form-row">
              <div className="field"><label className="label">Reorder level *</label><input className="input" type="number" min="0" step="1" value={form.reorderLevel} onChange={e=>set("reorderLevel",e.target.value)} required /><div className="help">Low-stock alerts trigger at or below this level.</div></div>
              <div className="field"><label className="label">Status</label><label style={{display:"flex", alignItems:"center", gap:10, minHeight:42, padding:"0 4px", fontSize:14}}><input type="checkbox" checked={form.isActive} onChange={e=>set("isActive",e.target.checked)} /> Active product</label></div>
            </div>
          </div>

          <div className="card form-section">
            <div className="panel-header"><div><h2 className="panel-title">Supplier</h2><div className="panel-sub">Embedded supplier details for this product.</div></div></div>
            <div className="form-row">
              <div className="field"><label className="label">Supplier name *</label><input className="input" value={form.supplierName} onChange={e=>set("supplierName",e.target.value)} required /></div>
              <div className="field"><label className="label">Location *</label><input className="input" value={form.supplierLocation} onChange={e=>set("supplierLocation",e.target.value)} required /></div>
            </div>
            <div className="field"><label className="label">Contact</label><input className="input" value={form.supplierContact} onChange={e=>set("supplierContact",e.target.value)} placeholder="Phone or email" /></div>
          </div>
        </div>

        <div>
          <div className="card form-section">
            <div className="panel-header"><div><h2 className="panel-title">Product preview</h2><div className="panel-sub">How this product will appear.</div></div></div>
            <div style={{border:"1px solid var(--border)", borderRadius:16, overflow:"hidden", background:"var(--surface-2)"}}>
              <div style={{height:180, background:"linear-gradient(135deg,#ECFDF5,#D1FAE5)", display:"flex", alignItems:"center", justifyContent:"center", color:"#059669"}}>
                {form.imageUrl ? <img src={form.imageUrl} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}} onError={(e)=>{ (e.target as HTMLImageElement).style.display="none"; }} /> : <div style={{textAlign:"center"}}><ImageIcon size={34} style={{margin:"0 auto 8px"}}/><div style={{fontSize:13,fontWeight:600}}>Product image</div></div>}
              </div>
              <div style={{padding:18, background:"var(--surface)"}}>
                <div style={{display:"flex", justifyContent:"space-between", gap:12, alignItems:"flex-start"}}>
                  <div><div style={{fontSize:12, color:"var(--primary)", fontWeight:700, textTransform:"uppercase", letterSpacing:".04em"}}>{form.category || "Category"}</div><div style={{fontSize:20, fontWeight:700, marginTop:4}}>{form.name || "Product name"}</div><div className="muted" style={{fontSize:13, marginTop:4}}>{form.sku || "SKU"} · {form.brand || "Brand"}</div></div>
                  <span className={form.isActive?"badge badge-ok":"badge badge-muted"}>{form.isActive?"Active":"Inactive"}</span>
                </div>
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"end", marginTop:18}}>
                  <div><div className="muted" style={{fontSize:12}}>Price</div><div style={{fontSize:24, fontWeight:700}}>{formatGhs(previewPrice > 0 ? previewPrice : 0)}</div></div>
                  <div style={{textAlign:"right"}}><div className="muted" style={{fontSize:12}}>Stock</div><div style={{fontSize:16, fontWeight:700}}>{Number(form.stock||0)}</div></div>
                </div>
              </div>
            </div>
          </div>

          <div className="card form-section">
            <div className="panel-header"><div><h2 className="panel-title">Image URL</h2><div className="panel-sub">Optional image link for visual context.</div></div></div>
            <div className="field"><label className="label">Image URL</label><input className="input" value={form.imageUrl} onChange={e=>set("imageUrl",e.target.value)} placeholder="https://..." /><div className="help">Use a full URL or leave empty. File upload storage can be added later.</div></div>
          </div>

          <div className="card form-section" style={{position:"sticky", top:92}}>
            <div style={{display:"flex", gap:10, justifyContent:"flex-end", flexWrap:"wrap"}}>
              <button type="button" className="btn btn-secondary" onClick={()=>nav("/products")}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={mut.isPending}><Save size={16}/>{mut.isPending?"Saving...":(mode==="create"?"Create product":"Save changes")}</button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
