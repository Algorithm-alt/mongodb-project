import { useQuery } from "@tanstack/react-query";
import { Package, Wallet, TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight, Clock, ShoppingBag } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { api } from "../lib/api";
import { formatGhs, formatDate, stockStatus, type Product } from "../lib/types";
import { Badge } from "../components/ui";
import { useNavigate } from "react-router-dom";

const COLORS = ["#059669","#10B981","#34D399","#6EE7B7","#A7F3D0","#D1FAE5"];
const monthNames = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export function DashboardPage() {
  const nav = useNavigate();
  const { data, isLoading, error } = useQuery({ queryKey:["dashboard"], queryFn: ()=> api<{data:any}>("/api/v1/analytics/dashboard") });
  const d = data?.data;
  const k = d?.kpis;
  const trend = (d?.charts?.salesTrend || []).map((x:any)=> ({ name: monthNames[x._id.m], revenue: x.revenuePesewas/100, orders: x.orders }));
  const cats = (d?.charts?.categoryDist || []).map((x:any)=> ({ name: x._id, value: x.count }));
  const revenueDelta = k && k.lastMonthRevenuePesewas > 0 ? ((k.monthRevenuePesewas - k.lastMonthRevenuePesewas) / k.lastMonthRevenuePesewas) * 100 : null;

  if (isLoading) return <DashboardSkeleton />;
  if (error || !d) return <div className="card" style={{padding:24}}><h3 style={{marginTop:0}}>Could not load dashboard</h3><p className="muted">{(error as any)?.message || "Unknown error"}</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Overview of your inventory, sales, and business performance.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={()=>nav("/products")}>View products</button>
          <button className="btn btn-primary" onClick={()=>nav("/sales/new")}>Record sale</button>
        </div>
      </div>

      <div className="kpi-grid">
        <Kpi label="Total Products" value={String(k.totalProducts)} meta={`${k.totalUnitsSold} units sold all-time`} icon={<Package size={20} color="#059669"/>} iconBg="#ECFDF5" />
        <Kpi label="Inventory Value" value={formatGhs(k.inventoryValuePesewas)} meta="Current active stock value" icon={<Wallet size={20} color="#0284C7"/>} iconBg="#EFF6FF" />
        <Kpi label="Month Revenue" value={formatGhs(k.monthRevenuePesewas)} meta={revenueDelta===null?"No previous month data":`${revenueDelta>=0?"+":""}${revenueDelta.toFixed(1)}% vs last month`} delta={revenueDelta} icon={<TrendingUp size={20} color="#059669"/>} iconBg="#ECFDF5" />
        <Kpi label="Low / Out of Stock" value={`${k.lowStockCount} / ${k.outOfStockCount}`} meta={`${k.todayOrders} orders today`} icon={<AlertTriangle size={20} color="#D97706"/>} iconBg="#FFFBEB" />
      </div>

      <div className="panel-grid">
        <div className="card panel">
          <div className="panel-header">
            <div><h2 className="panel-title">Revenue trend</h2><div className="panel-sub">Completed sales over the last 6 months (GHS)</div></div>
          </div>
          <div style={{width:"100%", height:300}}>
            {trend.length ? (
              <ResponsiveContainer>
                <AreaChart data={trend} margin={{top:10,right:10,left:-10,bottom:0}}>
                  <defs><linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#059669" stopOpacity={0.25}/><stop offset="95%" stopColor="#059669" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{fontSize:12, fill:"#64748B"}} axisLine={false} tickLine={false} />
                  <YAxis tick={{fontSize:12, fill:"#64748B"}} axisLine={false} tickLine={false} tickFormatter={(v)=>`₵${v}`} />
                  <Tooltip formatter={(v:any)=>[`GH₵ ${Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`,"Revenue"]} />
                  <Area type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} fill="url(#gRev)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <EmptyChart text="No sales data yet. Record a sale to see trends." />}
          </div>
        </div>

        <div className="card panel">
          <div className="panel-header">
            <div><h2 className="panel-title">Stock by category</h2><div className="panel-sub">Active products distribution</div></div>
          </div>
          <div style={{width:"100%", height:220}}>
            {cats.length ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={cats} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                    {cats.map((_:any,i:number)=><Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyChart text="No product categories yet." />}
          </div>
          <div style={{display:"grid", gap:8, marginTop:8}}>
            {cats.slice(0,5).map((c:any,i:number)=>(
              <div key={c.name} style={{display:"flex", justifyContent:"space-between", fontSize:13}}>
                <span style={{display:"flex", alignItems:"center", gap:8}}><span style={{width:8,height:8,borderRadius:999,background:COLORS[i%COLORS.length]}} />{c.name}</span>
                <span className="muted">{c.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-grid">
        <div className="card panel">
          <div className="panel-header">
            <div><h2 className="panel-title">Recent products</h2><div className="panel-sub">Latest updates in your catalog</div></div>
            <button className="btn btn-secondary" onClick={()=>nav("/products")}>See all</button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead>
              <tbody>
                {(d.recentProducts||[]).map((p:Product)=>{ const s=stockStatus(p); return (
                  <tr key={p._id} style={{cursor:"pointer"}} onClick={()=>nav(`/products/${p._id}/edit`)}>
                    <td><div className="name-cell"><div className="product-thumb">{p.name.slice(0,1)}</div><div><div className="product-name">{p.name}</div><div className="product-meta">{p.sku}</div></div></div></td>
                    <td className="muted">{p.category}</td>
                    <td>{formatGhs(p.pricePesewas)}</td>
                    <td>{p.stock}</td>
                    <td><Badge tone={s.tone}>{s.label}</Badge></td>
                  </tr>
                );})}
                {!d.recentProducts?.length && <tr><td colSpan={5} className="muted" style={{padding:24,textAlign:"center"}}>No products yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card panel">
          <div className="panel-header"><div><h2 className="panel-title">Low stock alerts</h2><div className="panel-sub">Products at or below reorder level</div></div></div>
          <div style={{display:"grid", gap:12}}>
            {(d.lowStockProducts||[]).length ? d.lowStockProducts.map((p:Product)=>{
              const pct = Math.max(5, Math.min(100, (p.stock / Math.max(p.reorderLevel,1)) * 100));
              const danger = p.stock === 0;
              return (
                <div key={p._id} style={{padding:"12px 0", borderBottom:"1px solid var(--border)"}}>
                  <div style={{display:"flex", justifyContent:"space-between", gap:12, marginBottom:8}}>
                    <div style={{minWidth:0}}><div style={{fontWeight:600, fontSize:14, whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.name}</div><div className="muted" style={{fontSize:12}}>{p.sku}</div></div>
                    <div style={{textAlign:"right", flexShrink:0}}><div style={{fontWeight:700, fontSize:14, color:danger?"var(--danger)":"var(--warning)"}}>{p.stock} left</div><div className="muted" style={{fontSize:12}}>reorder at {p.reorderLevel}</div></div>
                  </div>
                  <div style={{height:6, background:"var(--surface-3)", borderRadius:999, overflow:"hidden"}}><div style={{width:`${pct}%`, height:"100%", background:danger?"#EF4444":"#F59E0B", borderRadius:999}} /></div>
                </div>
              );
            }) : <div className="muted" style={{padding:"16px 0"}}>No low-stock products. You're in good shape.</div>}
          </div>
          <div style={{marginTop:18, paddingTop:16, borderTop:"1px solid var(--border)"}}>
            <div className="panel-title" style={{fontSize:16, marginBottom:12}}>Recent activity</div>
            <div style={{display:"grid", gap:12}}>
              {(d.recentActivity||[]).slice(0,5).map((a:any)=>(
                <div key={a._id} style={{display:"flex", gap:10, alignItems:"flex-start"}}>
                  <div style={{width:30,height:30,borderRadius:8,background:"var(--primary-soft)",color:"var(--primary)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Clock size={14}/></div>
                  <div style={{minWidth:0}}><div style={{fontSize:13, fontWeight:500}}>{formatAction(a.action)} {a.entity?.label ? <span className="muted">· {a.entity.label}</span>:null}</div><div className="muted" style={{fontSize:12}}>{a.actor?.name || "System"} · {formatDate(a.createdAt)}</div></div>
                </div>
              ))}
              {!d.recentActivity?.length && <div className="muted" style={{fontSize:13}}>No activity yet.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Kpi({label,value,meta,icon,iconBg,delta}:{label:string;value:string;meta:string;icon:any;iconBg:string;delta?:number|null}){
  return (
    <div className="card kpi-card">
      <div className="kpi-top"><div className="kpi-label">{label}</div><div className="kpi-icon" style={{background:iconBg}}>{icon}</div></div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-meta">
        {typeof delta === "number" ? (delta >= 0 ? <span className="kpi-up"><ArrowUpRight size={14} style={{display:"inline",verticalAlign:"-2px"}}/> {delta.toFixed(1)}%</span> : <span className="kpi-down"><ArrowDownRight size={14} style={{display:"inline",verticalAlign:"-2px"}}/> {Math.abs(delta).toFixed(1)}%</span>) : <ShoppingBag size={14}/>}
        <span>{meta}</span>
      </div>
    </div>
  );
}
function EmptyChart({text}:{text:string}){ return <div style={{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-muted)",fontSize:14,textAlign:"center",padding:20}}>{text}</div>; }
function formatAction(a:string){ return ({ "product.created":"Created product","product.updated":"Updated product","product.deleted":"Deleted product","sale.created":"Recorded sale","inventory.adjusted":"Adjusted stock" } as any)[a] || a; }
function DashboardSkeleton(){
  return <div><div style={{marginBottom:24}}><div className="skeleton" style={{height:36,width:220,marginBottom:8}}/><div className="skeleton" style={{height:18,width:360}}/></div><div className="kpi-grid">{[1,2,3,4].map(i=><div key={i} className="card" style={{padding:20}}><div className="skeleton" style={{height:14,width:100,marginBottom:16}}/><div className="skeleton" style={{height:34,width:140,marginBottom:10}}/><div className="skeleton" style={{height:12,width:160}}/></div>)}</div><div className="panel-grid"><div className="card panel"><div className="skeleton" style={{height:300}}/></div><div className="card panel"><div className="skeleton" style={{height:300}}/></div></div></div>;
}

