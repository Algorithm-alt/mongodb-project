import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, Boxes, ShoppingCart, BarChart3, LogOut, Search, Bell, Plus, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "../brand/Logo";
import { useAuth } from "../../lib/auth";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/products", label: "Products", icon: Package },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/sales", label: "Sales", icon: ShoppingCart },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const navg = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem("inventra_theme") || "light");
  useEffect(()=>{ document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light"); localStorage.setItem("inventra_theme", theme); },[theme]);
  const title = nav.find(n=> n.to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(n.to))?.label || "Inventra";
  const initials = (user?.name || "U").split(" ").map(s=>s[0]).slice(0,2).join("").toUpperCase();

  const NavItems = ({ mobile=false }:{mobile?:boolean}) => (
    <>
      {nav.map(n => { const Icon=n.icon; const active = n.to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(n.to);
        if (mobile) return <NavLink key={n.to} to={n.to} className={"mobile-nav-item"+(active?" active":"")}><Icon /><span>{n.label}</span></NavLink>;
        return <NavLink key={n.to} to={n.to} className={"nav-item"+(active?" active":"")}><Icon /><span>{n.label}</span></NavLink>;
      })}
    </>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div style={{padding:"8px 8px 18px", borderBottom:"1px solid rgba(255,255,255,.1)", marginBottom:8}}>
          <Logo light />
        </div>
        <div className="nav-section">Main</div>
        <NavItems />
        <div className="sidebar-foot">
          <div className="user-card">
            <div className="avatar">{initials}</div>
            <div style={{minWidth:0, flex:1}}>
              <div className="user-name" style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{user?.name}</div>
              <div className="user-role">{user?.role?.replace("_"," ")}</div>
            </div>
            <button className="btn-ghost" title="Log out" onClick={()=>{logout(); navg("/login");}} style={{color:"#A7F3D0", padding:8, borderRadius:8}}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <div>
              <div className="page-breadcrumb">Inventra / <strong>{title}</strong></div>
            </div>
            <div className="search-wrap" style={{marginLeft:8}}>
              <Search />
              <input className="input search-input" placeholder="Search products, sales..." onKeyDown={(e)=>{ if(e.key==="Enter"){ const v=(e.target as HTMLInputElement).value; if(v) navg(`/products?search=${encodeURIComponent(v)}`); } }} />
            </div>
          </div>
          <div className="topbar-right">
            <button className="btn btn-primary" onClick={()=>navg("/sales/new")}><Plus size={16}/> <span className="hide-sm">New Sale</span></button>
            <button className="icon-btn" onClick={()=>setTheme(t=>t==="dark"?"light":"dark")} aria-label="Toggle theme">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button>
            <button className="icon-btn" aria-label="Notifications"><Bell size={18}/><span className="dot" /></button>
            <div className="avatar" style={{width:40,height:40}}>{initials}</div>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>

      <nav className="mobile-nav"><div className="mobile-nav-inner"><NavItems mobile /></div></nav>
    </div>
  );
}
