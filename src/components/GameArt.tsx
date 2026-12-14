import { cn } from "./ui/cn";
export function GameArt({ title, hue1, hue2, className, small }: { title: string; hue1: number; hue2: number; className?: string; small?: boolean }) {
  return (
    <div aria-hidden className={cn("relative overflow-hidden", className)} style={{ background: `linear-gradient(135deg, hsl(${hue1} 70% 32%), hsl(${hue2} 75% 18%) 60%, hsl(${hue1} 60% 12%))` }}>
      <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(circle at 25% 20%, hsl(${hue2} 90% 65% / 0.55), transparent 55%), radial-gradient(circle at 80% 85%, hsl(${hue1} 90% 70% / 0.4), transparent 50%)` }} />
      <div className="absolute inset-x-0 bottom-0 p-3">
        <p className={cn("font-bold uppercase tracking-wide text-white drop-shadow", small ? "text-[13px] leading-tight" : "text-lg leading-tight")}>{title}</p>
      </div>
    </div>
  );
}
export function PriceBlock({ priceCents, discountPct, effectiveCents, large }: { priceCents: number; discountPct: number; effectiveCents: number; large?: boolean }) {
  if (priceCents === 0) return <span className="text-discount font-semibold">Free to Play</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      {discountPct > 0 ? <span className="rounded bg-discount-bg px-1.5 py-0.5 text-[13px] font-bold text-discount">-{discountPct}%</span> : null}
      <span className="flex flex-col leading-tight">
        {discountPct > 0 ? <span className={cn("text-text-muted line-through", large ? "text-sm" : "text-[11px]")}>${(priceCents / 100).toFixed(2)}</span> : null}
        <span className={cn("font-semibold text-text-primary", large ? "text-xl" : "text-sm")}>${(effectiveCents / 100).toFixed(2)}</span>
      </span>
    </span>
  );
}
export function Sparkline({ points, width = 220, height = 48 }: { points: { priceCents: number; discountPct: number }[]; width?: number; height?: number }) {
  if (points.length < 2) return <p className="text-xs text-text-muted">Not enough price history yet.</p>;
  const vals = points.map((p) => Math.round(p.priceCents * (1 - p.discountPct / 100)));
  const min = Math.min(...vals); const max = Math.max(...vals);
  const range = max - min || 1;
  const coords = vals.map((v, i) => `${(i / (vals.length - 1)) * (width - 8) + 4},${height - 6 - ((v - min) / range) * (height - 14)}`).join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Price history from $${(min / 100).toFixed(2)} to $${(max / 100).toFixed(2)}`} className="w-full max-w-[260px]">
      <polyline points={coords} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {vals.map((v, i) => <circle key={i} cx={(i / (vals.length - 1)) * (width - 8) + 4} cy={height - 6 - ((v - min) / range) * (height - 14)} r="2.5" fill="var(--accent)" />)}
    </svg>
  );
}
export function fmtPlaytime(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60); const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
export function timeAgo(isoStr: string | null): string {
  if (!isoStr) return "";
  const diff = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoStr).toLocaleDateString();
}
