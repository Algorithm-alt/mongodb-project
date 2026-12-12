import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, ShoppingCart, Search, Receipt } from "lucide-react";
import { api } from "../lib/api";
import { formatDate, formatGhs, type Product, type Sale } from "../lib/types";
import { Badge, Modal, Spinner, EmptyState } from "../components/ui";
import { useToast } from "../lib/toast";
import { useAuth } from "../lib/auth";
import { useLocation, useNavigate } from "react-router-dom";

type Line = { productId: string; name: string; sku: string; pricePesewas: number; stock: number; quantity: number };

export function SalesPage({ openNew }: { openNew?: boolean }) {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const nav = useNavigate();
  const loc = useLocation();
  const canSell = user?.role === "admin" || user?.role === "inventory_manager" || user?.role === "sales_officer";
  const [showNew, setShowNew] = useState(!!openNew);
  const [q, setQ] = useState("");
  useEffect(()=>{ if(openNew) setShowNew(true); },[openNew]);

  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const args = new URLSearchParams({limit:"20", page:String(page), search:q.trim()});
  if (from) args.set("from", from);
  if (to) args.set("to", `${to}T23:59:59.999Z`);
  const salesQ = useQuery({ queryKey:["sales", args.toString()], queryFn: ()=> api<{data:Sale[]; pagination:{total:number;totalPages:number}}>(`/api/v1/sales?${args}`) });
  const pg = salesQ.data?.pagination;
  const retry = useRef<{payload:string;key:string} | null>(null);
  const productsQ = useQuery({ queryKey:["products","salepick"], queryFn: ()=> api<{data:Product[]; pagination:any}>("/api/v1/products?limit=100&status=in_stock&sortBy=name&sortDir=asc"), enabled: showNew });
  const filteredSales = salesQ.data?.data || [];
  const products = (productsQ.data?.data || []).filter(p=>p.isActive && p.stock>0);

  const [lines, setLines] = useState<Line[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [discountGhs, setDiscountGhs] = useState("0");
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [prodSearch, setProdSearch] = useState("");

  const subtotal = lines.reduce((s,l)=>s + l.pricePesewas*l.quantity, 0);
  const discountPesewas = Math.max(0, Math.round((Number(discountGhs)||0)*100));
  const total = Math.max(0, subtotal - discountPesewas);

  const addProduct = (p: Product) => {
    setLines(prev => {
      const ex = prev.find(l=>l.productId===p._id);
      if (ex) return prev.map(l=> l.productId===p._id ? { ...l, quantity: Math.min(l.quantity+1, p.stock) } : l);
      return [...prev, { productId: p._id, name: p.name, sku: p.sku, pricePesewas: p.pricePesewas, stock: p.stock, quantity: 1 }];
    });
  };
  const updateQty = (id:string, qty:number) => setLines(prev => prev.map(l=> l.productId===id ? { ...l, quantity: Math.max(1, Math.min(qty, l.stock)) } : l));
  const removeLine = (id:string) => setLines(prev=>prev.filter(l=>l.productId!==id));

  const createMut = useMutation({
    mutationFn: (payload:any)=> api<{data:Sale}>("/api/v1/sales", {method:"POST", body:JSON.stringify(payload)}),
    onSuccess: (r)=> {
      retry.current = null;
      setPage(1); setQ(""); setFrom(""); setTo("");
      qc.invalidateQueries({queryKey:["notifications"]});
      toast.push({title:"Sale recorded", message:`${r.data.transactionId} · ${formatGhs(r.data.totalPesewas)}`});
      setShowNew(false); setLines([]); setCustomerName(""); setNotes(""); setDiscountGhs("0"); setProdSearch("");
      qc.invalidateQueries({queryKey:["sales"]}); qc.invalidateQueries({queryKey:["products"]}); qc.invalidateQueries({queryKey:["dashboard"]}); qc.invalidateQueries({queryKey:["movements"]});
      if (loc.pathname==="/sales/new") nav("/sales");
    },
    onError: (e:any)=> toast.push({title:"Sale failed", message:e.message, kind:"error"})
  });

  const submitSale = (e:React.FormEvent) => {
    e.preventDefault();
    if (!lines.length) return toast.push({title:"Add items", message:"Select at least one product.", kind:"error"});
    if (discountPesewas > subtotal) return toast.push({title:"Invalid discount", message:"Discount cannot exceed subtotal.", kind:"error"});
    const payload = {
      items: lines.map(l=>({ productId: l.productId, quantity: l.quantity })),
      paymentMethod,
      discountPesewas,
      customer: customerName.trim() ? { name: customerName.trim() } : null,
      notes: notes.trim() || undefined,
    };
    const signature = JSON.stringify(payload);
    if (retry.current?.payload !== signature) retry.current = {payload:signature, key:crypto.randomUUID()};
    createMut.mutate({...payload, idempotencyKey:retry.current.key});
  };

  const filteredProducts = products.filter(p => { const s=prodSearch.toLowerCase(); return !s || p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s) || p.brand.toLowerCase().includes(s); }).slice(0,8);

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Sales</h1><p className="page-sub">Record transactions and review sales history.</p></div>
        <div className="page-actions">{canSell && <button className="btn btn-primary" onClick={()=>setShowNew(true)}><Plus size={16}/> Record sale</button>}</div>
      </div>

      <div className="card panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <div className="search-wrap" style={{width:"min(340px,100%)"}}><Search /><input aria-label="Search sales" className="input search-input" placeholder="Transaction, customer, SKU..." maxLength={80} value={q} onChange={e=>{setPage(1);setQ(e.target.value);}} /></div>
            <label>From <input className="input" type="date" value={from} max={to} onChange={e=>{setPage(1);setFrom(e.target.value);}} /></label>
            <label>Through <input className="input" type="date" value={to} min={from} onChange={e=>{setPage(1);setTo(e.target.value);}} /></label>
            {(q || to || from) && <button className="btn btn-secondary" onClick={()=>{setQ("");setFrom("");setTo("");setPage(1);}}>Clear</button>}
          </div>
          {pg && <div className="toolbar-right muted" style={{fontSize:13}}>{filteredSales.length} of {pg.total} sales</div>}
        </div>
        {salesQ.error ? <p role="alert">Could not load sales.</p> : salesQ.isLoading ? <div style={{padding:30,textAlign:"center"}}><Spinner dark/></div> : !filteredSales.length && (q||from||to) ? <p>No sales match these filters.</p> : filteredSales.length===0 ? (
          <EmptyState icon={<Receipt size={24}/>} title="No sales yet" message="Record your first sale to start tracking revenue and stock movement." action={canSell?<button className="btn btn-primary" onClick={()=>setShowNew(true)}>Record sale</button>:undefined} />
        ) : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Transaction</th><th>Items</th><th>Customer</th><th>Payment</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {filteredSales.map(s=>(
                <tr key={s._id}>
                  <td><div style={{fontWeight:600}}>{s.transactionId}</div><div className="product-meta">{s.createdBy?.name || "-"}{s.isDemo && <span className="demo-tag">Fictional sale</span>}</div></td>
                  <td className="muted">{(s.items||[]).map((i:any)=>`${i.name} x${i.quantity}`).slice(0,2).join(", ")}{(s.items||[]).length>2?` +${s.items.length-2} more`:""}</td>
                  <td>{s.customer?.name || <span className="muted">Walk-in</span>}</td>
                  <td style={{textTransform:"capitalize"}}>{s.paymentMethod?.replace("_"," ")}</td>
                  <td style={{fontWeight:700}}>{formatGhs(s.totalPesewas)}</td>
                  <td><Badge tone={s.status==="completed"?"ok":s.status==="pending"?"warn":"muted"}>{s.status}</Badge></td>
                  <td className="muted">{formatDate(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
        {pg && pg.totalPages > 1 && <div className="table-footer">
          <button className="page-btn" disabled={page===1} onClick={()=>setPage(page-1)}>Prev</button>
          <span>Page {page} of {pg.totalPages}</span>
          <button className="page-btn" disabled={page>=pg.totalPages} onClick={()=>setPage(page+1)}>Next</button>
        </div>}
      </div>

      {showNew && canSell && <Modal title="Record new sale" subtitle="Select products, confirm quantities, and complete the transaction." onClose={()=>{ setShowNew(false); if(loc.pathname==="/sales/new") nav("/sales"); }} wide>
        <form onSubmit={submitSale}>
          <div className="sale-layout">
            <div>
              <div className="field">
                <label className="label">Add products</label>
                <div className="search-wrap"><Search /><input className="input search-input" placeholder="Search available products..." value={prodSearch} onChange={e=>setProdSearch(e.target.value)} /></div>
              </div>
              <div style={{display:"grid", gap:8, maxHeight:260, overflow:"auto", paddingRight:4}}>
                {productsQ.isLoading ? <Spinner dark/> : filteredProducts.map(p=>(
                  <button type="button" key={p._id} onClick={()=>addProduct(p)} className="card" style={{padding:"12px 14px", display:"flex", justifyContent:"space-between", gap:12, alignItems:"center", textAlign:"left", borderColor:"var(--border)"}}>
                    <div style={{minWidth:0}}><div style={{fontWeight:600, fontSize:14}}>{p.name}</div><div className="muted" style={{fontSize:12}}>{p.sku} · {p.stock} available</div></div>
                    <div style={{fontWeight:700, color:"var(--primary)", flexShrink:0}}>{formatGhs(p.pricePesewas)}</div>
                  </button>
                ))}
                {!productsQ.isLoading && filteredProducts.length===0 && <div className="muted" style={{fontSize:14, padding:"10px 0"}}>No matching in-stock products.</div>}
              </div>

              <div style={{marginTop:18}}>
                <div className="label">Sale items</div>
                {lines.length===0 ? <div className="muted" style={{fontSize:14, padding:"14px 0"}}>No items added yet.</div> : (
                  <div style={{display:"grid", gap:10}}>
                    {lines.map(l=>(
                      <div key={l.productId} style={{display:"grid", gridTemplateColumns:"minmax(0,1fr) 90px 100px 36px", gap:10, alignItems:"center"}}>
                        <div style={{minWidth:0}}><div style={{fontWeight:600, fontSize:14, whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{l.name}</div><div className="muted" style={{fontSize:12}}>{formatGhs(l.pricePesewas)}</div></div>
                        <input className="input" type="number" min={1} max={l.stock} value={l.quantity} onChange={e=>updateQty(l.productId, Number(e.target.value))} />
                        <div style={{fontWeight:700, textAlign:"right"}}>{formatGhs(l.pricePesewas*l.quantity)}</div>
                        <button type="button" className="icon-btn" onClick={()=>removeLine(l.productId)} aria-label="Remove" style={{color:"var(--danger)"}}><Trash2 size={16}/></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="card" style={{padding:18, background:"var(--surface-2)", border:"1px solid var(--border)"}}>
                <div className="field"><label className="label">Customer name (optional)</label><input className="input" value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="Walk-in customer" /></div>
                <div className="field"><label className="label">Payment method</label><select className="input" value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option value="cash">Cash</option><option value="momo">Mobile Money</option><option value="card">Card</option><option value="bank_transfer">Bank Transfer</option></select></div>
                <div className="field"><label className="label">Discount (GHS)</label><input className="input" type="number" min="0" step="0.01" value={discountGhs} onChange={e=>setDiscountGhs(e.target.value)} /></div>
                <div className="field"><label className="label">Notes</label><textarea className="input" style={{minHeight:80, resize:"vertical"}} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Optional note" /></div>
                <div style={{borderTop:"1px solid var(--border)", paddingTop:14, marginTop:8, display:"grid", gap:8}}>
                  <div style={{display:"flex", justifyContent:"space-between"}}><span className="muted">Subtotal</span><span>{formatGhs(subtotal)}</span></div>
                  <div style={{display:"flex", justifyContent:"space-between"}}><span className="muted">Discount</span><span>-{formatGhs(discountPesewas)}</span></div>
                  <div style={{display:"flex", justifyContent:"space-between", fontSize:20, fontWeight:700, paddingTop:6}}><span>Total</span><span style={{color:"var(--primary)"}}>{formatGhs(total)}</span></div>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={()=>{ setShowNew(false); if(loc.pathname==="/sales/new") nav("/sales"); }}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={createMut.isPending || !lines.length}><ShoppingCart size={16}/>{createMut.isPending?"Processing...":"Complete sale"}</button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}
