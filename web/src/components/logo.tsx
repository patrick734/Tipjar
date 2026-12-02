import { SITE } from "@/config/site";

/** The Tipjar mark: a jar (pink) with a coin (mint) dropping in. Drawn on a 64 grid. */
export const JAR = "M20 22h24v4c4 2 6 6 6 12v10a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8V38c0-6 2-10 6-12z";

export function LogoMark({ size = 32, glow = false }: { size?: number; glow?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={glow ? { filter: "drop-shadow(0 0 10px rgba(255,122,217,0.45))" } : undefined}>
      <path d={JAR} fill="none" stroke="#FF7AD9" strokeWidth="4" strokeLinejoin="round" />
      <rect x="18" y="16" width="28" height="6" rx="2" fill="#FF7AD9" />
      <circle cx="32" cy="9" r="6" fill="#7CF2B4" />
      <circle cx="32" cy="42" r="6" fill="#7CF2B4" opacity="0.55" />
    </svg>
  );
}

/** The brand name as a logo, with a pink first letter. */
export function Wordmark({ className = "" }: { className?: string }) {
  const name = SITE.brand.name;
  return (
    <span className={`font-semibold tracking-tight ${className}`}>
      <span className="text-gold">{name.slice(0, 1)}</span>
      {name.slice(1)}
    </span>
  );
}
