import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../lib/auth";

export function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-muted)"}}><div><div className="spinner dark" style={{margin:"0 auto 12px"}} />Loading Inventra...</div></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
