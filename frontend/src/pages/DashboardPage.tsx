import { useQuery } from "@tanstack/react-query";
import { Package, Wallet, TrendingUp, AlertTriangle, Plus, ArrowUpRight, ShoppingBag, Boxes, Truck, Activity } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { api } from "../lib/api";
import { formatGhs, stockStatus, type Product } from "../lib/types";
import { useAuth } from "../lib/auth";

const CATEGORY_COLORS = ["#087f46","#22c55e","#6ee7b7","#0f766e","#84cc16","#a7f3d0","#94a3b8","#166534"];
const monthNames = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function formatCompactPesewas(pesewas: number) {
  const ghs = pesewas / 100;
  const abs = Math.abs(ghs);
  if (abs >= 1_000_000) return `GH₵ ${(ghs/1_000_000).toFixed(2)}M`;
  if (abs >= 100_000) return `GH₵ ${(ghs/1000).toFixed(1)}K`;
  return `GH₵ ${ghs.toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2})}`;
}
function formatAxis(v: number) {
  if (Math.abs(v) >= 1000000) return `${(v/1000000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `${(v/1000).toFixed(0)}K`;
  return `${v}`;
}
function relativeTime(iso?: string) {
  if (!iso) return "-";
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const mins = Math.floor(diff/60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins/60);
  if (hrs < 24) return `${hrs} hour${hrs===1?"":"s"} ago`;
  const days = Math.floor(hrs/24);
  return `${days} day${days===1?"":"s"} ago`;
}

export function DashboardPage() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [range, setRange] = useState("30");
  const [metric, setMetric] = useState<"revenue"|"units">("revenue");
  const { data, isLoading, error } = useQuery({ queryKey:["dashboard"], queryFn: ()=> api<{data:any}>("/api/v1/analytics/dashboard") });
  const d = data?.data;
  const k = d?.kpis;

  const trend = useMemo(()=> (d?.charts?.salesTrend || []).map((x:any)=> ({ name: monthNames[x._id.m], revenue: x.revenuePesewas/100, units: x.units, orders: x.orders })), [d]);
  const cats = useMemo(()=> (d?.charts?.categoryDist || []).map((x:any)=> ({ name: x._id, count: x.count, value: x.valuePesewas })), [d]);
  const totalCat = cats.reduce((s:any,c:any)=>s+c.count,0) || 0;
  const firstName = (user?.name || "Admin").split(" ")[0] || "Admin";

  const revenueDelta = k && k.lastMonthRevenuePesewas > 0 ? ((k.monthRevenuePesewas - k.lastMonthRevenuePesewas) / k.lastMonthRevenuePesewas) * 100 : null;
  const low = k?.lowStockCount ?? 0;
  const out = k?.outOfStockCount ?? 0;
  const today = new Date().toLocaleDateString(undefined, { weekday:"long", year:"numeric", month:"long", day:"numeric" });

  if (isLoading) return <DashboardSkeleton />;
  if (error || !d) return <div className="card panel"><h3 style={{marginTop:0}}>Could not load dashboard</h3><p className="muted">{(error as any)?.message || "Unknown error"}</p></div>;

  const insights = buildInsights(k, d, revenueDelta);

  return (
    <div className="dashboard">
      <div className="welcome-row">
        <div className="min-w-0">
          <h1 className="welcome-title">Welcome back, {firstName}!</h1>
          <p className="welcome-sub">Here's what's happening with your inventory today. <span className="hide-mobile">{today}</span></p>
        </div>
        <div className="welcome-actions">
          <select className="date-select" value={range} onChange={e=>setRange(e.target.value)} aria-label="Date range">
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
          <button className="btn btn-primary" onClick={()=>nav("/products/new")}><Plus size={16}/> New Product</button>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Key metrics">
        <MetricCard label="Total Products" value={String(k.totalProducts)} description={`${k.totalProducts} active products in catalog`} icon={<Package size={18} />} tone="green" />
        <MetricCard label="Inventory Value" value={formatCompactPesewas(k.inventoryValuePesewas)} fullValue={formatGhs(k.inventoryValuePesewas)} description="Current active stock value" icon={<Wallet size={18} />} tone="green" />
        <MetricCard label="Sales Revenue" value={formatCompactPesewas(k.totalRevenuePesewas)} fullValue={formatGhs(k.totalRevenuePesewas)} description={revenueDelta===null ? `This month: ${formatGhs(k.monthRevenuePesewas)}` : `${revenueDelta>=0?"+":""}${revenueDelta.toFixed(1)}% vs last month`} icon={<TrendingUp size={18} />} tone="green" />
        <MetricCard label="Low Stock Items" value={String(low)} description={`${out} out of stock · ${low} low stock`} icon={<AlertTriangle size={18} />} tone={low+out>0?"red":"green"} />
      </section>

      <section className="analytics-row">
        <div className="analytics-main">
          <div className="charts-row">
            <div className="card chart-card">
              <div className="chart-head">
                <div>
                  <h2 className="chart-title">Sales Trend</h2>
                  <p className="chart-sub">Revenue and units sold over time</p>
                </div>
                <div className="seg" role="tablist" aria-label="Metric">
                  <button className={metric==="revenue"?"active":""} onClick={()=>setMetric("revenue")}>Revenue</button>
                  <button className={metric==="units"?"active":""} onClick={()=>setMetric("units")}>Units</button>
                </div>
              </div>
              <div style={{width:"100%", height:200}}>
                {trend.length ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--muted)" }} />
                      <YAxis width={56} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--muted)" }} tickFormatter={(v)=> metric==="revenue" ? `GH₵${formatAxis(v)}` : formatAxis(v)} />
                      <Tooltip formatter={(v:any)=> metric==="revenue" ? [`GH₵ ${Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`, "Revenue"] : [Number(v||0), "Units"]} />
                      <Area type="monotone" dataKey={metric} stroke="#087f46" strokeWidth={2} fill="url(#salesFill)" dot={false} activeDot={{ r: 4 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <EmptyChart text="No sales data yet. Record a sale to see trends." />}
              </div>
            </div>

            <div className="card chart-card">
              <div className="chart-head">
                <div>
                  <h2 className="chart-title">Category Distribution</h2>
                  <p className="chart-sub">Products by category</p>
                </div>
              </div>
              <div style={{display:"grid", gridTemplateColumns:"140px minmax(0,1fr)", gap:12, alignItems:"center"}}>
                <div style={{width:140, height:140, position:"relative"}}>
                  {cats.length ? (
                    <ResponsiveContainer width="100%" height={140}>
                      <PieChart>
                        <Pie data={cats} dataKey="count" nameKey="name" innerRadius={42} outerRadius={62} paddingAngle={2} stroke="none">
                          {cats.map((_:any,i:number)=><Cell key={i} fill={CATEGORY_COLORS[i%CATEGORY_COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v:any,n:any)=>[v, n]} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <div style={{height:140}} />}
                  <div style={{position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", pointerEvents:"none"}}>
                    <div style={{fontSize:20, fontWeight:700, color:"var(--foreground)", lineHeight:1}}>{k.totalProducts}</div>
                    <div style={{fontSize:10, color:"var(--muted)", marginTop:3}}>Products</div>
                  </div>
                </div>
                <div className="legend-list">
                  {cats.slice(0,6).map((c:any,i:number)=>(
                    <div className="legend-row" key={c.name}>
                      <div className="legend-name"><span className="legend-dot" style={{background:CATEGORY_COLORS[i%CATEGORY_COLORS.length]}} /><span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.name}</span></div>
                      <div className="legend-meta">{c.count} ({totalCat?Math.round((c.count/totalCat)*100):0}%)</div>
                    </div>
                  ))}
                  {!cats.length && <div className="muted" style={{fontSize:12}}>No categories yet.</div>}
                </div>
              </div>
            </div>
          </div>

          <div className="alerts-row">
            <div className="card list-card">
              <div className="list-head">
                <div className="list-title-wrap">
                  <div style={{color:"#d97706", marginTop:1}}><AlertTriangle size={16} /></div>
                  <div>
                    <h2 className="list-title">Low Stock Alerts</h2>
                    <p className="list-sub">Products that need restocking</p>
                  </div>
                </div>
                <button className="link-btn" onClick={()=>nav("/inventory")}>View All</button>
              </div>
              <div>
                {(d.lowStockProducts||[]).slice(0,3).map((p:Product)=> (
                  <div className="alert-row" key={p._id}>
                    <div className="thumb">{(p.images?.[0] ? <img src={p.images[0]} alt="" /> : p.name.slice(0,1))}</div>
                    <div style={{minWidth:0, flex:1}}>
                      <div className="alert-name" title={p.name}>{p.name}</div>
                      <div className="alert-meta">{p.sku} · {p.category}</div>
                    </div>
                    <span className="stock-pill">{p.stock} left</span>
                  </div>
                ))}
                {!(d.lowStockProducts||[]).length && <div className="muted" style={{fontSize:12, padding:"12px 0"}}>No low stock alerts.</div>}
              </div>
            </div>

            <div className="card list-card">
              <div className="list-head">
                <div className="list-title-wrap">
                  <div style={{color:"var(--primary)", marginTop:1}}><Activity size={16} /></div>
                  <div>
                    <h2 className="list-title">Recent Activity</h2>
                    <p className="list-sub">Latest inventory and sales updates</p>
                  </div>
                </div>
              </div>
              <div className="activity-list">
                {(d.recentActivity||[]).slice(0,3).map((a:any)=> (
                  <div className="activity-item" key={a._id}>
                    <div className={`activity-dot ${activityTone(a.action)}`}>{activityIcon(a.action)}</div>
                    <div style={{minWidth:0}}>
                      <div className="activity-text">{formatAction(a.action)}{a.entity?.label ? <span className="muted"> — {a.entity.label}</span> : ""}</div>
                      <div className="activity-time">{relativeTime(a.createdAt)}</div>
                    </div>
                  </div>
                ))}
                {!(d.recentActivity||[]).length && <div className="muted" style={{fontSize:12, padding:"12px 0"}}>No recent activity.</div>}
              </div>
            </div>
          </div>
        </div>

        <aside className="insights-card" aria-label="Business insights">
          <div style={{display:"flex", alignItems:"center", gap:8}}>
            <TrendingUp size={18} color="var(--primary)" />
            <h2 className="chart-title" style={{fontSize:16}}>Insights</h2>
          </div>
          <p className="chart-sub">Key takeaways for your inventory</p>
          <div className="insight-list">
            {insights.map((ins:any)=> (
              <div className="insight-item" key={ins.id}>
                <div className="insight-icon">{ins.icon}</div>
                <div>
                  <div className="insight-value">{ins.value}</div>
                  <div className="insight-text">{ins.text}</div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="card table-card">
        <div className="list-head" style={{marginBottom:12}}>
          <div className="list-title-wrap">
            <div style={{color:"var(--primary)", marginTop:1}}><Package size={16} /></div>
            <div>
              <h2 className="list-title">Recent Products</h2>
              <p className="list-sub">Recently added or updated inventory items</p>
            </div>
          </div>
          <button className="link-btn" onClick={()=>nav("/products")}>View All Products</button>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Brand</th><th>Price (GHS)</th><th>Stock</th><th>Status</th><th>Updated</th></tr></thead>
            <tbody>
              {(d.recentProducts||[]).map((p:Product)=>{ const s=stockStatus(p); return (
                <tr key={p._id} style={{cursor:"pointer"}} onClick={()=>nav(`/products/${p._id}/edit`)}>
                  <td><div className="td-product"><div className="thumb">{(p.images?.[0]?<img src={p.images[0]} alt=""/>:p.name.slice(0,1))}</div><div><div className="td-name">{p.name}</div></div></div></td>
                  <td className="muted">{p.sku}</td>
                  <td>{p.category}</td>
                  <td className="muted">{p.brand}</td>
                  <td style={{fontVariantNumeric:"tabular-nums"}}>{formatGhs(p.pricePesewas)}</td>
                  <td style={{fontVariantNumeric:"tabular-nums"}}>{p.stock}</td>
                  <td><span className={`badge ${s.tone==="ok"?"badge-ok":s.tone==="warn"?"badge-warn":s.tone==="danger"?"badge-danger":"badge-muted"}`}>{s.label}</span></td>
                  <td className="muted">{new Date(p.updatedAt || p.createdAt).toLocaleDateString()}</td>
                </tr>
              );})}
              {!(d.recentProducts||[]).length && <tr><td colSpan={8} className="muted" style={{padding:20}}>No products yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function MetricCard({label,value,description,icon,tone="green",fullValue}:{label:string;value:string;description:string;icon:any;tone?:"green"|"red"|"blue";fullValue?:string;}){
  return (
    <article className="kpi-card">
      <div className="kpi-card-top">
        <div className={`kpi-icon ${tone}`}>{icon}</div>
        <div style={{minWidth:0}}>
          <p className="kpi-label">{label}</p>
          <p className="kpi-value" title={fullValue || value}>{value}</p>
        </div>
      </div>
      <p className="kpi-desc">{description}</p>
    </article>
  );
}

function buildInsights(k:any, d:any, revenueDelta:number|null) {
  const out = [] as any[];
  if (revenueDelta !== null) out.push({ id:"growth", icon:<ArrowUpRight size={14}/>, value:`${revenueDelta>=0?"+":""}${revenueDelta.toFixed(1)}%`, text:"Sales revenue vs last month" });
  out.push({ id:"month", icon:<ShoppingBag size={14}/>, value:String(k.monthOrders||0), text:"Orders completed this month" });
  out.push({ id:"units", icon:<Boxes size={14}/>, value:String(k.totalUnitsSold||0), text:"Units sold all-time" });
  const topCat = d?.charts?.categoryDist?.[0]?._id;
  out.push({ id:"topcat", icon:<Truck size={14}/>, value: topCat || "—", text: topCat ? "Top category by product count" : "Add products to see category insights" });
  return out.slice(0,4);
}
function activityTone(action:string){ if(action.includes("sale")) return "blue"; if(action.includes("delete")) return "red"; if(action.includes("stock")||action.includes("inventory")) return "amber"; return "green"; }
function activityIcon(action:string){ if(action.includes("sale")) return <ShoppingBag size={12}/>; if(action.includes("stock")||action.includes("inventory")) return <Boxes size={12}/>; return <Package size={12}/>; }
function formatAction(a:string){ return ({ "product.created":"Product created","product.updated":"Product updated","product.deleted":"Product deleted","sale.created":"Sale recorded","inventory.adjusted":"Stock adjusted" } as any)[a] || a.replace(/[._]/g," "); }
function EmptyChart({text}:{text:string}){ return <div style={{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--muted)",fontSize:12,textAlign:"center",padding:20}}>{text}</div>; }
function DashboardSkeleton(){
  return <div className="dashboard"><div style={{height:60}} className="skeleton" /><div className="kpi-grid">{[1,2,3,4].map(i=><div key={i} className="kpi-card"><div className="skeleton" style={{height:14,width:90,marginBottom:12}}/><div className="skeleton" style={{height:28,width:120}}/></div>)}</div><div className="skeleton" style={{height:280}} /></div>;
}
