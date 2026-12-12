export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id="lg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#087F46" />
        </linearGradient>
      </defs>
      <path d="M32 6 L56 18 L32 30 L8 18 Z" fill="url(#lg1)" />
      <path d="M8 18 L32 30 L32 58 L8 46 Z" fill="url(#lg2)" />
      <path d="M32 30 L56 18 L56 46 L32 58 Z" fill="#ECFDF5" />
      <path d="M32 30 L32 58" stroke="#A7F3D0" strokeWidth="1.2" opacity=".8" />
    </svg>
  );
}
export function Logo({ showTag = true, light = false, size = 32 }: { showTag?: boolean; light?: boolean; size?: number }) {
  const color = light ? "#F8FAFC" : "var(--foreground)";
  const tag = light ? "rgba(236,253,245,.72)" : "var(--muted)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <LogoMark size={size} />
      <div>
        <div style={{ fontSize: size > 36 ? 26 : 22, fontWeight: 700, color, letterSpacing: "-.02em", lineHeight: 1.1 }}>Inventra</div>
        {showTag && <div style={{ fontSize: 12, color: tag, marginTop: 2 }}>Inventory. Simplified.</div>}
      </div>
    </div>
  );
}
