import React from "react";
export function Badge({ tone="muted", children }: { tone?: "ok"|"warn"|"danger"|"muted"; children: React.ReactNode }) {
  const cls = tone==="ok"?"badge badge-ok":tone==="warn"?"badge badge-warn":tone==="danger"?"badge badge-danger":"badge badge-muted";
  return <span className={cls}>{children}</span>;
}
export function Spinner({ dark }: { dark?: boolean }) { return <span className={dark?"spinner dark":"spinner"} aria-label="Loading" />; }

export function EmptyState({ icon, title, message, action }: { icon?: React.ReactNode; title: string; message: string; action?: React.ReactNode }) {
  return <div className="empty"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{message}</p>{action ? <div style={{marginTop:16}}>{action}</div> : null}</div>;
}

export function Modal({ title, subtitle, children, onClose, wide }: { title: string; subtitle?: string; children: React.ReactNode; onClose: ()=>void; wide?: boolean }) {
  return (
    <div className="modal-overlay" onMouseDown={(e)=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className={wide?"modal modal-lg":"modal"} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div><h3 className="modal-title">{title}</h3>{subtitle && <div className="modal-sub">{subtitle}</div>}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
