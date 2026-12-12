import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, clearToken, getStoredUser, getToken, setStoredUser, setToken } from "./api";
import type { User } from "./types";
import { useQueryClient } from "@tanstack/react-query";

type AuthCtx = { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; logout: () => void; refresh: () => Promise<void>; };
const Ctx = createContext<AuthCtx>(null as any);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queries = useQueryClient();
  const [user, setUser] = useState<User | null>(getStoredUser<User>());
  const [loading, setLoading] = useState(true);
  const refresh = async () => {
    const token = getToken();
    if (!token) { setUser(null); setLoading(false); return; }
    try { const r = await api<{data:User}>("/api/v1/auth/me"); setUser(r.data); setStoredUser(r.data); }
    catch { clearToken(); setUser(null); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, []);
  const login = async (email: string, password: string) => {
    const r = await api<{data:{token:string; user:User}}>("/api/v1/auth/login", { method:"POST", body: JSON.stringify({email,password}) });
    setToken(r.data.token); setStoredUser(r.data.user); setUser(r.data.user);
  };
  const logout = () => { clearToken(); queries.clear(); setUser(null); };
  const value = useMemo(()=>({user,loading,login,logout,refresh}),[user,loading]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useAuth(){ return useContext(Ctx); }
