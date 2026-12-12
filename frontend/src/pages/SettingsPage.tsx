import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { User, Lock, Building2, Save, ShieldAlert } from "lucide-react";
import { api } from "../lib/api";
import { Spinner } from "../components/ui";
import { useToast } from "../lib/toast";
import { useAuth } from "../lib/auth";

type Settings = { companyName: string; currency: string; defaultReorderLevel: number; supportEmail: string; theme: "light" | "dark" };

export function SettingsPage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";

  const [profile, setProfile] = useState({ name: "", email: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [biz, setBiz] = useState<Settings | null>(null);

  const settingsQ = useQuery({ queryKey: ["settings"], queryFn: () => api<{ data: Settings }>("/api/v1/settings") });

  useEffect(() => { if (user) setProfile({ name: user.name, email: user.email }); }, [user]);
  useEffect(() => { if (settingsQ.data) setBiz(settingsQ.data.data); }, [settingsQ.data]);

  const profileMut = useMutation({
    mutationFn: () => api("/api/v1/settings/profile", { method: "PATCH", body: JSON.stringify({ name: profile.name, email: profile.email }) }),
    onSuccess: async () => { await refresh(); toast.push({ title: "Profile updated" }); },
    onError: (e: any) => toast.push({ title: "Update failed", message: e.message, kind: "error" }),
  });

  const pwMut = useMutation({
    mutationFn: () => api("/api/v1/settings/password", { method: "POST", body: JSON.stringify({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }) }),
    onSuccess: () => { toast.push({ title: "Password changed" }); setPw({ currentPassword: "", newPassword: "", confirm: "" }); },
    onError: (e: any) => toast.push({ title: "Change failed", message: e.message, kind: "error" }),
  });

  const bizMut = useMutation({
    mutationFn: () => {
      const { companyName, defaultReorderLevel, supportEmail, theme } = biz!;
      return api("/api/v1/settings", { method: "PATCH", body: JSON.stringify({ companyName, defaultReorderLevel: Number(defaultReorderLevel), supportEmail, theme }) });
    },
    onSuccess: (_r, _v) => {
      toast.push({ title: "Settings saved" });
      if (biz) { document.documentElement.setAttribute("data-theme", biz.theme); localStorage.setItem("inventra_theme", biz.theme); }
    },
    onError: (e: any) => toast.push({ title: "Save failed", message: e.message, kind: "error" }),
  });

  function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.newPassword.length < 8) return toast.push({ title: "Weak password", message: "Use at least 8 characters.", kind: "error" });
    if (pw.newPassword !== pw.confirm) return toast.push({ title: "Mismatch", message: "Passwords do not match.", kind: "error" });
    pwMut.mutate();
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Settings</h1><p className="page-sub">Manage your profile, security, and business preferences.</p></div>
      </div>

      <div style={{ display: "grid", gap: 20, maxWidth: 760 }}>
        <div className="card panel">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, color: "var(--foreground)" }}><User size={18} /> <h3 style={{ margin: 0, fontSize: 16 }}>Profile</h3></div>
          <form onSubmit={(e) => { e.preventDefault(); profileMut.mutate(); }}>
            <div className="form-row">
              <div className="field"><label className="label">Name</label><input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required /></div>
              <div className="field"><label className="label">Email</label><input className="input" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} required /></div>
            </div>
            <div className="field"><label className="label">Role</label><input className="input" value={(user?.role || "").replace("_", " ")} disabled /></div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}><button className="btn btn-primary" disabled={profileMut.isPending}><Save size={16} /> {profileMut.isPending ? "Saving..." : "Save profile"}</button></div>
          </form>
        </div>

        <div className="card panel">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, color: "var(--foreground)" }}><Lock size={18} /> <h3 style={{ margin: 0, fontSize: 16 }}>Password</h3></div>
          <form onSubmit={submitPassword}>
            <div className="field"><label className="label">Current password</label><input className="input" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></div>
            <div className="form-row">
              <div className="field"><label className="label">New password</label><input className="input" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /></div>
              <div className="field"><label className="label">Confirm new password</label><input className="input" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required /></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}><button className="btn btn-primary" disabled={pwMut.isPending}><Lock size={16} /> {pwMut.isPending ? "Updating..." : "Change password"}</button></div>
          </form>
        </div>

        <div className="card panel">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, color: "var(--foreground)" }}><Building2 size={18} /> <h3 style={{ margin: 0, fontSize: 16 }}>Business settings</h3></div>
          {!isAdmin ? (
            <div className="muted" style={{ display: "flex", alignItems: "center", gap: 8, padding: 8 }}><ShieldAlert size={16} /> Only administrators can edit business settings.</div>
          ) : settingsQ.isLoading || !biz ? <div style={{ padding: 24, textAlign: "center" }}><Spinner dark /></div> : (
            <form onSubmit={(e) => { e.preventDefault(); bizMut.mutate(); }}>
              <div className="form-row">
                <div className="field"><label className="label">Company name</label><input className="input" value={biz.companyName} onChange={(e) => setBiz({ ...biz, companyName: e.target.value })} required /></div>
                <div className="field"><label className="label">Support email</label><input className="input" type="email" value={biz.supportEmail} onChange={(e) => setBiz({ ...biz, supportEmail: e.target.value })} required /></div>
              </div>
              <div className="form-row">
                <div className="field"><label className="label">Default reorder level</label><input className="input" type="number" min={0} value={biz.defaultReorderLevel} onChange={(e) => setBiz({ ...biz, defaultReorderLevel: Number(e.target.value) })} /></div>
                <div className="field"><label className="label">Currency</label><input className="input" value="GHS" disabled /></div>
                <div className="field"><label className="label">Theme</label><select className="input" value={biz.theme} onChange={(e) => setBiz({ ...biz, theme: e.target.value as "light" | "dark" })}>
                  <option value="light">Light</option><option value="dark">Dark</option>
                </select></div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}><button className="btn btn-primary" disabled={bizMut.isPending}><Save size={16} /> {bizMut.isPending ? "Saving..." : "Save settings"}</button></div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
