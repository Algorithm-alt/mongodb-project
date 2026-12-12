export function LogoMark({ size = 42 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id="lg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <path d="M32 6 L56 18 L32 30 L8 18 Z" fill="url(#lg1)" />
      <path d="M8 18 L32 30 L32 58 L8 46 Z" fill="url(#lg2)" />
      <path d="M32 30 L56 18 L56 46 L32 58 Z" fill="#ECFDF5" />
      <path d="M32 6 L56 18 L32 30 L8 18 Z" stroke="#065F46" strokeWidth="1.2" opacity=".25" />
      <path d="M8 18 L32 30 L32 58 L8 46 Z" stroke="#064E3B" strokeWidth="1.2" opacity=".18" />
      <path d="M32 30 L56 18 L56 46 L32 58 Z" stroke="#059669" strokeWidth="1.2" opacity=".2" />
      <path d="M32 30 L32 58" stroke="#A7F3D0" strokeWidth="1.2" opacity=".7" />
      <path d="M20 24 L20 40" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M44 24 L44 40" stroke="rgba(5,150,105,.25)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
export function Logo({ size = 42, showTag = true, light = false }: { size?: number; showTag?: boolean; light?: boolean }) {
  return (
    <div className="brand" style={{ padding: 0, margin: 0, border: "none" }}>
      <div className="brand-mark"><LogoMark size={size} /></div>
      <div>
        <div className="brand-name" style={light ? { color: "white" } : undefined}>Inventra</div>
        {showTag && <div className="brand-tag" style={light ? { color: "#A7F3D0" } : undefined}>Inventory. Simplified.</div>}
      </div>
    </div>
  );
}
