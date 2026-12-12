import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { Logo } from "../components/brand/Logo";
import { Boxes, ShieldCheck, BarChart3, ArrowRight } from "lucide-react";

export function LoginPage() {
  const { user, login, loading } = useAuth();
  const loc = useLocation() as any;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!loading && user) return <Navigate to={loc.state?.from || "/"} replace />;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null); setBusy(true);
    try { await login(email, password); }
    catch (err:any) { setError(err.message || "Login failed"); }
    finally { setBusy(false); }
  };
  return (
    <div className="auth-shell">
      <div className="auth-hero">
        <div className="auth-hero-inner">
          <Logo light size={48} />
          <h1>Inventory control,<br/>beautifully simple.</h1>
          <p>Inventra gives electronics retailers a clear, reliable view of stock, sales, and performance — powered by MongoDB.</p>
          <div className="auth-features">
            <div className="auth-feature"><div className="auth-feature-icon"><Boxes size={18}/></div><div><strong>Real-time stock visibility</strong><span>Track products, low stock, and movements with confidence.</span></div></div>
            <div className="auth-feature"><div className="auth-feature-icon"><BarChart3 size={18}/></div><div><strong>Actionable analytics</strong><span>See revenue, top products, and inventory value at a glance.</span></div></div>
            <div className="auth-feature"><div className="auth-feature-icon"><ShieldCheck size={18}/></div><div><strong>Secure role-based access</strong><span>Admin, manager, and sales roles with protected actions.</span></div></div>
          </div>
        </div>
        <div style={{position:"relative",zIndex:1, color:"#A7F3D0", fontSize:13}}>© {new Date().getFullYear()} Inventra. Built for academic demonstration.</div>
      </div>
      <div className="auth-form-side">
        <div className="auth-card">
          <div style={{marginBottom:24}}><Logo size={40} showTag={false} /></div>
          <h2>Welcome back</h2>
          <p className="sub">Sign in to manage your inventory and sales.</p>
          {error && <div className="auth-error">{error}</div>}
          <form onSubmit={submit}>
            <div className="field">
              <label className="label" htmlFor="email">Email address</label>
              <input id="email" className="input" autoComplete="username" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@inventra.com" required />
            </div>
            <div className="field">
              <label className="label" htmlFor="password">Password</label>
              <input id="password" className="input" autoComplete="current-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required />
            </div>
            <div className="auth-form-options">
              <span />
              <Link className="auth-link" to="/forgot-password">Forgot password?</Link>
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy} style={{width:"100%", justifyContent:"center", marginTop:8, height:44}}>
              {busy ? <span className="spinner" /> : <><span>Sign in</span><ArrowRight size={16}/></>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
