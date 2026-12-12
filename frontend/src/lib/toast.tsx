import React, { createContext, useContext, useState, useCallback } from "react";
type Toast = { id: number; title: string; message?: string; kind?: "ok"|"error" };
const Ctx = createContext<{push:(t:Omit<Toast,"id">)=>void}>(null as any);
export function ToastProvider({children}:{children:React.ReactNode}){
  const [items,setItems]=useState<Toast[]>([]);
  const push = useCallback((t:Omit<Toast,"id">)=>{ const id=Date.now()+Math.random(); setItems(p=>[...p,{...t,id}]); setTimeout(()=>setItems(p=>p.filter(x=>x.id!==id)), 3200); },[]);
  return <Ctx.Provider value={{push}}>{children}<div className="toast-wrap">{items.map(t=><div key={t.id} className={t.kind==="error"?"toast error":"toast"}><div className="toast-title">{t.title}</div>{t.message&&<div className="toast-msg">{t.message}</div>}</div>)}</div></Ctx.Provider>;
}
export function useToast(){ return useContext(Ctx); }
