import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, Boxes, ShoppingCart, BarChart3, LogOut, Search, Bell, Moon, Sun, ChevronDown, Database, Users, FileBarChart, Activity, UserCog, Settings as SettingsIcon, Menu, X, AlertTriangle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Logo } from "../brand/Logo";
import { useAuth } from "../../lib/auth";
import { api } from "../../lib/api";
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

function timeAgo(iso?: string) {
  if (!iso) return "";
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function actionLabel(action?: string) {
  if (!action) return "Update";
  const map: Record<string, string> = {
    "product.created": "Product created",
    "product.updated": "Product updated",
    "product.deleted": "Product deleted",
    "sale.created": "Sale recorded",
    "inventory.adjusted": "Stock adjusted",
    "seed.demo_history": "Demo history seeded",
    "auth.login": "Signed in",
  };
  return map[action] || action.replace(/[._]/g, " ");
}

function NotificationsPanel({ notifications, canSeeActivity, onGo }: { notifications: any; canSeeActivity: boolean; onGo: (path: string) => void }) {
  return (
    <div className="notif-menu" role="menu" aria-label="Notifications">
      <div className="notif-head"><span>Notifications</span><span className="notif-badge">{notifications?.counts?.total ?? 0}</span></div>
      <div className="notif-section">Low and out of stock · {notifications?.lowStock?.length ?? 0} of {notifications?.counts?.total ?? 0}</div>
      {notifications?.lowStock?.length ? notifications.lowStock.map((p: any) => (
        <button key={p._id} className="notif-item" role="menuitem" onClick={() => onGo("/inventory")}>
          <span className="notif-icon warn"><AlertTriangle size={14}/></span>
          <span className="notif-copy">
            <span className="notif-title">{p.name}</span>
            <span className="notif-sub">{p.stock} left · reorder at {p.reorderLevel}</span>
          </span>
        </button>
      )) : <div className="notif-empty">No low-stock alerts.</div>}
      <div className="notif-section">Recent events</div>
      {notifications?.activity?.length ? notifications.activity.map((a: any) => (
        <div key={a._id} className="notif-item static">
          <span className="notif-icon"><Activity size={14}/></span>
          <span className="notif-copy">
            <span className="notif-title">{actionLabel(a.action)}{a.entity?.label ? ` — ${a.entity.label}` : ""}</span>
            <span className="notif-sub">{timeAgo(a.createdAt)}</span>
          </span>
        </div>
      )) : <div className="notif-empty">No recent events.</div>}
      {canSeeActivity && (
        <button className="notif-link" role="menuitem" onClick={() => onGo("/activity-logs")}>
          View activity log
        </button>
      )}
    </div>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const navg = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem("inventra_theme") || "light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileNotifOpen, setMobileNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const mobileNotifRef = useRef<HTMLDivElement>(null);
  const { data: notifResp } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<{ data: any }>("/api/v1/analytics/notifications"),
    enabled: !!user,
    refetchInterval: 60000,
  });
  const notifications = notifResp?.data;
  const notifCount = notifications?.counts?.total ?? 0;

  useEffect(()=>{ document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light"); localStorage.setItem("inventra_theme", theme); },[theme]);
  useEffect(()=>{ setMenuOpen(false); setMoreOpen(false); setNotifOpen(false); setMobileNotifOpen(false); },[loc.pathname]);
  useEffect(()=>{
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (mobileNotifRef.current && !mobileNotifRef.current.contains(target)) setMobileNotifOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false); setMoreOpen(false); setNotifOpen(false); setMobileNotifOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && searchRef.current?.offsetWidth) {
        e.preventDefault(); searchRef.current.select();
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDoc);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  },[]);
  const initials = (user?.name || "U").split(" ").filter(Boolean).map(s=>s[0]).slice(0,2).join("").toUpperCase();
  const role = (user?.role || "").replace("_"," ");

  const canSee = (n: NavItem) => !n.roles || (user?.role ? n.roles.includes(user.role) : false);
  const visibleManagement = managementNav.filter(canSee);
  const mobilePrimary = primaryNav.slice(0, 4);
  const canSeeActivity = visibleManagement.some(n => n.to === "/activity-logs");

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
          {visibleManagement.length > 0 && <div className="nav-group-label">Management</div>}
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
              <input ref={searchRef} className="search-input" placeholder="Search products by name, SKU or brand" aria-label="Search products"
                onKeyDown={(e)=>{ if(e.key==="Enter"){ const v=(e.target as HTMLInputElement).value.trim(); if(v) navg(`/products?search=${encodeURIComponent(v)}`); } }} />
              <span className="search-kbd">Ctrl K</span>
            </div>
          </div>
          <div className="topbar-right">
            <button className="icon-btn" onClick={()=>setTheme(t=>t==="dark"?"light":"dark")} aria-label="Toggle theme" title="Toggle theme">
              {theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}
            </button>
            <div className="notif-wrap" ref={notifRef}>
              <button className="icon-btn" onClick={()=>setNotifOpen(v=>!v)} aria-label={`Notifications${notifCount ? `, ${notifCount} alerts` : ""}`} title="Notifications" aria-expanded={notifOpen} aria-haspopup="menu">
                <Bell size={18}/>{notifCount > 0 && <span className="dot" />}
              </button>
              {notifOpen && <NotificationsPanel notifications={notifications} canSeeActivity={canSeeActivity} onGo={(path)=>{ setNotifOpen(false); navg(path); }} />}
            </div>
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
            <span style={{fontSize:18, fontWeight:700, color:"#ecfdf5"}}>Inventra</span>
          </div>
          <div style={{display:"flex", alignItems:"center", gap:6}}>
            <button className="icon-btn" onClick={()=>setTheme(t=>t==="dark"?"light":"dark")} aria-label="Toggle theme">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button>
            <div className="notif-wrap" ref={mobileNotifRef}>
              <button className="icon-btn" onClick={()=>setMobileNotifOpen(v=>!v)} aria-label={`Notifications${notifCount ? `, ${notifCount} alerts` : ""}`} aria-expanded={mobileNotifOpen} aria-haspopup="menu">
                <Bell size={18}/>{notifCount > 0 && <span className="dot" />}
              </button>
              {mobileNotifOpen && <NotificationsPanel notifications={notifications} canSeeActivity={canSeeActivity} onGo={(path)=>{ setMobileNotifOpen(false); navg(path); }} />}
            </div>
            <button className="avatar" onClick={()=>navg("/settings")} aria-label="Profile settings">{initials}</button>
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
          <div className="more-sheet" role="menu" onClick={(e)=>e.stopPropagation()} style={{width:"100%", background:"var(--surface)", borderTopLeftRadius:16, borderTopRightRadius:16, padding:"12px 12px 88px", boxShadow:"0 -8px 30px rgba(0,0,0,0.2)", maxHeight:"70vh", overflowY:"auto"}}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:"4px 8px 12px"}}>
              <span style={{fontWeight:700, fontSize:15, color:"var(--foreground)"}}>More</span>
              <button className="icon-btn" onClick={()=>setMoreOpen(false)} aria-label="Close menu"><X size={18}/></button>
            </div>
            <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(130px,1fr))", gap:8}}>
              {[...primaryNav.slice(4), ...visibleManagement].map(n => <NavLinkItem key={n.to} n={n} />)}
              <button className="nav-item" onClick={()=>{logout(); navg("/login");}}><LogOut/>Log out</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

