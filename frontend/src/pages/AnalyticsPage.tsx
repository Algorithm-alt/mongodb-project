import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts";
import { api } from "../lib/api";
import { formatGhs } from "../lib/types";

const COLORS = ["#059669","#10B981","#34D399","#6EE7B7","#A7F3D0","#F59E0B"];
const monthNames = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export function AnalyticsPage() {
  const { data, isLoading, error } = useQuery({ queryKey:["dashboard"], queryFn: ()=> api<{data:any}>("/api/v1/analytics/dashboard") });
  const d = data?.data;
  const k = d?.kpis;
  const trend = (d?.charts?.salesTrend || []).map((x:any)=> ({ name: monthNames[x._id.m], revenue: x.revenuePesewas/100, orders: x.orders, units: x.units }));
  const cats = (d?.charts?.categoryDist || []).map((x:any)=> ({ name: x._id, count: x.count, value: x.valuePesewas/100 }));
  const top = (d?.charts?.topProducts || []).map((x:any)=> ({ name: x.name?.length>18 ? x.name.slice(0,18)+"…" : x.name, revenue: x.revenuePesewas/100, units: x.unitsSold }));

  if (isLoading) return <div className="card panel"><div className="skeleton" style={{height:320}}/></div>;
  if (error || !d) return <div className="card panel"><h3 style={{marginTop:0}}>Could not load analytics</h3><p className="muted">{(error as any)?.message}</p></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Analytics</h1><p className="page-sub">Revenue, product performance, and inventory insights from MongoDB aggregations.</p></div>
      </div>

      <div className="kpi-grid">
        <div className="card kpi-card"><div className="kpi-label">Total revenue</div><div className="kpi-value" style={{marginTop:10}}>{formatGhs(k.totalRevenuePesewas)}</div><div className="kpi-meta">All completed sales</div></div>
        <div className="card kpi-card"><div className="kpi-label">Avg. order value</div><div className="kpi-value" style={{marginTop:10}}>{formatGhs(k.averageOrderValuePesewas)}</div><div className="kpi-meta">Revenue / orders</div></div>
        <div className="card kpi-card"><div className="kpi-label">Units sold</div><div className="kpi-value" style={{marginTop:10}}>{k.totalUnitsSold}</div><div className="kpi-meta">Across all transactions</div></div>
        <div className="card kpi-card"><div className="kpi-label">Inventory value</div><div className="kpi-value" style={{marginTop:10}}>{formatGhs(k.inventoryValuePesewas)}</div><div className="kpi-meta">Current active stock</div></div>
      </div>

      <div className="panel-grid">
        <div className="card panel">
          <div className="panel-header"><div><h2 className="panel-title">Revenue & orders</h2><div className="panel-sub">Monthly trend (last 6 months)</div></div></div>
          <div style={{width:"100%", height:320}}>
            {trend.length ? <ResponsiveContainer><LineChart data={trend} margin={{top:10,right:10,left:-10,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{fontSize:12,fill:"#64748B"}} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{fontSize:12,fill:"#64748B"}} axisLine={false} tickLine={false} tickFormatter={(v)=>`₵${v}`} />
              <YAxis yAxisId="right" orientation="right" tick={{fontSize:12,fill:"#64748B"}} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v:any, n:any)=> n==="revenue" ? [`GH₵ ${Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`, "Revenue"] : [v, n]} />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} dot={{r:3}} />
              <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#F59E0B" strokeWidth={2} dot={{r:3}} />
            </LineChart></ResponsiveContainer> : <div className="muted" style={{padding:40,textAlign:"center"}}>No sales data yet.</div>}
          </div>
        </div>
        <div className="card panel">
          <div className="panel-header"><div><h2 className="panel-title">Category distribution</h2><div className="panel-sub">Products by category</div></div></div>
          <div style={{width:"100%", height:260}}>
            {cats.length ? <ResponsiveContainer><PieChart><Pie data={cats} dataKey="count" nameKey="name" innerRadius={65} outerRadius={95} paddingAngle={3}>{cats.map((_:any,i:number)=><Cell key={i} fill={COLORS[i%COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer> : <div className="muted" style={{padding:40,textAlign:"center"}}>No category data.</div>}
          </div>
          <div style={{display:"grid", gap:8}}>
            {cats.slice(0,6).map((c:any,i:number)=>(<div key={c.name} style={{display:"flex",justifyContent:"space-between",fontSize:13}}><span style={{display:"flex",alignItems:"center",gap:8}}><span style={{width:8,height:8,borderRadius:999,background:COLORS[i%COLORS.length]}}/>{c.name}</span><span className="muted">{c.count} items · {formatGhs(Math.round(c.value*100))}</span></div>))}
          </div>
        </div>
      </div>

      <div className="card panel">
        <div className="panel-header"><div><h2 className="panel-title">Top products by revenue</h2><div className="panel-sub">Best performing products from completed sales.</div></div></div>
        <div style={{width:"100%", height:340}}>
          {top.length ? <ResponsiveContainer><BarChart data={top} layout="vertical" margin={{top:5,right:20,left:10,bottom:5}}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
            <XAxis type="number" tick={{fontSize:12,fill:"#64748B"}} axisLine={false} tickLine={false} tickFormatter={(v)=>`₵${v}`} />
            <YAxis type="category" dataKey="name" tick={{fontSize:12,fill:"#64748B"}} axisLine={false} tickLine={false} width={140} />
            <Tooltip formatter={(v:any)=>[`GH₵ ${Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`, "Revenue"]} />
            <Bar dataKey="revenue" fill="#059669" radius={[0,6,6,0]} barSize={22} />
          </BarChart></ResponsiveContainer> : <div className="muted" style={{padding:40,textAlign:"center"}}>No sales yet. Top products will appear after transactions.</div>}
        </div>
      </div>
    </div>
  );
}

