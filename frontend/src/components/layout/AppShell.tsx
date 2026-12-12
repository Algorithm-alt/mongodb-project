import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, Boxes, ShoppingCart, BarChart3, LogOut, Search, Bell, Moon, Sun, ChevronDown, Database, Users, FileBarChart, Activity, UserCog, Settings as SettingsIcon, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "../brand/Logo";
import { useAuth } from "../../lib/auth";
import type { Role } from "../../lib/types";

type NavItem = { to: string; label: string; icon: any; roles?: Role[] };

const primaryNav: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/products", label: "Products", icon: Package },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/sales", label: "Sales", icon: ShoppingCart },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
];

const managementNav: NavItem[] = [
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/reports", label: "Reports", icon: FileBarChart, roles: ["admin", "inventory_manager"] },
  { to: "/activity-logs", label: "Activity Logs", icon: Activity, roles: ["admin", "inventory_manager"] },
  { to: "/users", label: "Users", icon: UserCog, roles: ["admin"] },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const navg = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem("inventra_theme") || "light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(()=>{ document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light"); localStorage.setItem("inventra_theme", theme); },[theme]);
  useEffect(()=>{ setMenuOpen(false); setMoreOpen(false); },[loc.pathname]);
  useEffect(()=>{
    const onDoc = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener("mousedown", onDoc); return ()=>document.removeEventListener("mousedown", onDoc);
  },[]);
  const initials = (user?.name || "U").split(" ").filter(Boolean).map(s=>s[0]).slice(0,2).join("").toUpperCase();
  const role = (user?.role || "").replace("_"," ");

  const canSee = (n: NavItem) => !n.roles || (user?.role ? n.roles.includes(user.role) : false);
  const visibleManagement = managementNav.filter(canSee);
  const mobilePrimary = primaryNav.slice(0, 4);

  const NavLinkItem = ({ n, mobile=false }:{ n: NavItem; mobile?: boolean }) => {
    const Icon = n.icon; const active = n.to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(n.to);
    if (mobile) return <NavLink to={n.to} className={"mobile-nav-item"+(active?" active":"")}><Icon /><span>{n.label}</span></NavLink>;
    return <NavLink to={n.to} className={"nav-item"+(active?" active":"")}><Icon /><span>{n.label}</span></NavLink>;
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><Logo light /></div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="nav-group-label">Main</div>
          {primaryNav.map(n => <NavLinkItem key={n.to} n={n} />)}
          {visibleManagement.length > 0 && <div className="nav-group-label" style={{ marginTop: 16 }}>Management</div>}
          {visibleManagement.map(n => <NavLinkItem key={n.to} n={n} />)}
        </nav>
        <div className="sidebar-foot">
          <div className="mongo-badge" aria-label="Powered by MongoDB">
            <div className="mongo-badge-mark"><Database size={14} /></div>
            <div style={{minWidth:0}}>
              <div className="mongo-badge-title">Powered by MongoDB</div>
              <div className="mongo-badge-sub">Document database</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <div className="search-wrap desktop-only">
              <Search />
              <input className="search-input" placeholder="Search products, sales, customers..." aria-label="Global search"
                onKeyDown={(e)=>{ if(e.key==="Enter"){ const v=(e.target as HTMLInputElement).value.trim(); if(v) navg(`/products?search=${encodeURIComponent(v)}`); } }} />
              <span className="search-kbd">Ctrl K</span>
            </div>
          </div>
          <div className="topbar-right">
            <button className="icon-btn" onClick={()=>setTheme(t=>t==="dark"?"light":"dark")} aria-label="Toggle theme" title="Toggle theme">
              {theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}
            </button>
            <button className="icon-btn" aria-label="Notifications" title="Notifications"><Bell size={18}/><span className="dot" /></button>
            <div style={{position:"relative"}} ref={menuRef}>
              <button className="profile-trigger" onClick={()=>setMenuOpen(v=>!v)} aria-haspopup="menu" aria-expanded={menuOpen}>
                <div className="avatar">{initials}</div>
                <div className="profile-meta hide-mobile">
                  <div className="profile-name">{user?.name || "User"}</div>
                  <div className="profile-role">{role}</div>
                </div>
                <ChevronDown size={16} color="var(--muted)" />
              </button>
              {menuOpen && (
                <div className="profile-menu" role="menu">
                  <div style={{padding:"10px 10px 8px", borderBottom:"1px solid var(--border)", marginBottom:4}}>
                    <div style={{fontSize:13, fontWeight:600, color:"var(--foreground)"}}>{user?.name}</div>
                    <div style={{fontSize:12, color:"var(--muted)"}}>{user?.email}</div>
                  </div>
                  <button className="profile-menu-item" role="menuitem" onClick={()=>{logout(); navg("/login");}}><LogOut size={15}/> <span>Log out</span></button>
                </div>
              )}
            </div>
          </div>
        </header>

        <header className="mobile-topbar">
          <div style={{display:"flex", alignItems:"center", gap:10}}>
            <div style={{width:30,height:30}}><svg width="30" height="30" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M32 6 L56 18 L32 30 L8 18 Z" fill="#6EE7B7"/><path d="M8 18 L32 30 L32 58 L8 46 Z" fill="#10B981"/><path d="M32 30 L56 18 L56 46 L32 58 Z" fill="#ECFDF5"/></svg></div>
            <span style={{fontSize:18, fontWeight:700, color:"var(--foreground)"}}>Inventra</span>
          </div>
          <div style={{display:"flex", alignItems:"center", gap:8}}>
            <button className="icon-btn" onClick={()=>setTheme(t=>t==="dark"?"light":"dark")} aria-label="Toggle theme">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button>
            <button className="avatar" style={{width:34,height:34}} onClick={()=>{logout(); navg("/login");}} aria-label="Log out">{initials}</button>
          </div>
        </header>

        <main className="content"><Outlet /></main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <div className="mobile-nav-inner">
          {mobilePrimary.map(n => <NavLinkItem key={n.to} n={n} mobile />)}
          <button className={"mobile-nav-item"+(moreOpen?" active":"")} onClick={()=>setMoreOpen(v=>!v)} aria-expanded={moreOpen} aria-haspopup="menu">
            {moreOpen?<X/>:<Menu/>}<span>More</span>
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div onClick={()=>setMoreOpen(false)} style={{position:"fixed", inset:0, background:"rgba(0,0,0,0.4)", zIndex:60, display:"flex", alignItems:"flex-end"}}>
          <div role="menu" onClick={(e)=>e.stopPropagation()} style={{width:"100%", background:"var(--surface)", borderTopLeftRadius:16, borderTopRightRadius:16, padding:"12px 12px 88px", boxShadow:"0 -8px 30px rgba(0,0,0,0.2)", maxHeight:"70vh", overflowY:"auto"}}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:"4px 8px 12px"}}>
              <span style={{fontWeight:700, fontSize:15, color:"var(--foreground)"}}>More</span>
              <button className="icon-btn" onClick={()=>setMoreOpen(false)} aria-label="Close menu"><X size={18}/></button>
            </div>
            <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(130px,1fr))", gap:8}}>
              {[...primaryNav.slice(4), ...visibleManagement].map(n => <NavLinkItem key={n.to} n={n} />)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

