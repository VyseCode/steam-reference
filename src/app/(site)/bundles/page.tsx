"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, fmtPrice } from "@/lib/api-client";
import type { GameSummary } from "@/lib/domain/types";
import { GameArt } from "@/components/GameArt";
import { Badge, Button, EmptyState, ErrorState, Input, Skeleton, Toasts, useToasts } from "@/components/ui/primitives";
import { CheckIcon, SparkleIcon } from "@/components/icons";
import { cn } from "@/components/ui/cn";

type Quote = {
  items: { gameId: string; slug: string; title: string; hue1: number; hue2: number; priceCents: number; discountPct: number; effectiveCents: number; owned: boolean }[];
  buyableCount: number; subtotalCents: number; discountPct: number; discountCents: number; totalCents: number;
};
type SavedBundle = { id: string; name: string; gameCount: number; subtotalCents: number; discountPct: number; totalCents: number };

export default function BundlesPage() {
  const router = useRouter();
  const toasts = useToasts();
  const [catalog, setCatalog] = useState<GameSummary[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [quote, setQuote] = useState<Quote | null>(null);
  const [name, setName] = useState("My Forge Bundle");
  const [saved, setSaved] = useState<SavedBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"wallet" | "card">("card");
  const [lastBundleId, setLastBundleId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const me = await apiFetch<{ user: unknown }>("/api/auth/me");
    if (me.ok && !me.data.user) { setAuthed(false); setLoading(false); return; }
    setAuthed(true);
    const [g, b] = await Promise.all([
      apiFetch<GameSummary[]>("/api/games?limit=100&sort=title"),
      apiFetch<SavedBundle[]>("/api/bundles"),
    ]);
    if (g.ok) setCatalog(g.data);
    else setError(g.error.message);
    if (b.ok) setSaved(b.data);
    setLoading(false);
  }, []);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function refreshQuote(ids: string[]) {
    if (!ids.length) { setQuote(null); return; }
    const r = await apiFetch<Quote>("/api/bundles/quote", { method: "POST", body: JSON.stringify({ gameIds: ids }) });
    if (r.ok) setQuote(r.data);
    else toasts.err(r.error.message);
  }
  function toggle(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      refreshQuote([...next]);
      return next;
    });
  }
  async function saveBundle() {
    if (!picked.size) { toasts.err("Pick at least one game"); return; }
    setBusy(true);
    const r = await apiFetch<{ id: string }>("/api/bundles", { method: "POST", body: JSON.stringify({ name: name.trim() || "Bundle", gameIds: [...picked] }) });
    setBusy(false);
    if (r.ok) { setLastBundleId(r.data.id); toasts.ok("Bundle saved — checkout below"); load(); }
    else toasts.err(r.error.message);
  }
  async function checkoutBundle(id: string) {
    setBusy(true);
    const r = await apiFetch(`/api/bundles/${id}/checkout`, { method: "POST", body: JSON.stringify(method === "card" ? { method, cardNumber: "4242 4242 4242 4242" } : { method }) });
    setBusy(false);
    if (r.ok) { toasts.ok("Bundle purchased (simulated) — games in your library"); router.push("/library"); }
    else toasts.err(r.error.message);
  }

  if (authed === false) return <EmptyState title="Sign in to build bundles" body="Stack games for tier discounts: 3+ games −10%, 5+ −15%, 8+ −25%." action={<Button onClick={() => router.push("/login")}>Sign In</Button>} />;
  if (loading) return <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[16/10]" />)}</div>;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary"><SparkleIcon size={24} className="text-accent" /> Bundle Builder</h1>
        <Badge tone="accent">Creative</Badge>
      </div>
      <p className="max-w-2xl text-sm text-text-secondary">Pick games to stack a bundle discount on top of sale prices: <strong className="text-text-primary">3+ games −10%</strong>, <strong className="text-text-primary">5+ −15%</strong>, <strong className="text-text-primary">8+ −25%</strong>. Owned games are excluded automatically.</p>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {catalog.map((g) => {
            const on = picked.has(g.id);
            return (
              <button key={g.id} onClick={() => toggle(g.id)} aria-pressed={on} className={cn("relative overflow-hidden rounded border-2 text-left transition-all cursor-pointer", on ? "border-accent" : "border-border-subtle hover:border-text-muted")}>
                <GameArt title={g.title} hue1={g.hue1} hue2={g.hue2} className="aspect-[16/8]" small />
                <span className="flex items-center justify-between bg-bg-panel px-2.5 py-1.5 text-xs">
                  <span className="truncate text-text-secondary">{fmtPrice(g.effectiveCents)}{g.discountPct > 0 ? ` (−${g.discountPct}%)` : ""}</span>
                  {on ? <span className="inline-flex items-center gap-0.5 font-semibold text-accent"><CheckIcon size={13} /> Added</span> : <span className="text-text-muted">+ Add</span>}
                </span>
              </button>
            );
          })}
        </div>

        <aside className="flex flex-col gap-4">
          <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-text-primary">Bundle quote</h2>
            {quote ? (
              <>
                <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                  {quote.items.map((i) => (
                    <div key={i.gameId} className="flex items-center justify-between text-[13px]">
                      <Link href={`/games/${i.slug}`} className="truncate text-text-secondary hover:text-accent">{i.title}{i.owned ? <span className="text-text-muted"> (owned)</span> : ""}</Link>
                      <span className={i.owned ? "text-text-muted line-through" : "text-text-primary"}>{fmtPrice(i.effectiveCents)}</span>
                    </div>
                  ))}
                </div>
                <dl className="flex flex-col gap-1 border-t border-border-subtle pt-2 text-sm">
                  <div className="flex justify-between"><dt className="text-text-secondary">Subtotal ({quote.buyableCount} games)</dt><dd className="text-text-primary">{fmtPrice(quote.subtotalCents)}</dd></div>
                  {quote.discountPct > 0 ? <div className="flex justify-between"><dt className="text-text-secondary">Bundle discount (−{quote.discountPct}%)</dt><dd className="text-discount">-{fmtPrice(quote.discountCents)}</dd></div> : <p className="text-xs text-text-muted">Add {3 - quote.buyableCount > 0 ? `${3 - quote.buyableCount} more game(s)` : ""} to unlock −10%.</p>}
                  <div className="flex justify-between text-base font-bold"><dt className="text-text-primary">Total</dt><dd className="text-text-primary">{fmtPrice(quote.totalCents)}</dd></div>
                </dl>
              </>
            ) : <p className="text-sm text-text-muted">Select games on the left to see a live quote.</p>}
            <Input name="bundle-name" label="Bundle name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            <Button loading={busy} onClick={saveBundle} disabled={!picked.size}>Save Bundle</Button>
            {lastBundleId ? (
              <div className="flex flex-col gap-2 rounded bg-bg-raised p-3">
                <label className="flex items-center gap-2 text-[13px] text-text-secondary cursor-pointer"><input type="radio" name="bpay" checked={method === "card"} onChange={() => setMethod("card")} className="accent-accent-strong" /> Test card 4242… (simulated)</label>
                <label className="flex items-center gap-2 text-[13px] text-text-secondary cursor-pointer"><input type="radio" name="bpay" checked={method === "wallet"} onChange={() => setMethod("wallet")} className="accent-accent-strong" /> Wallet balance</label>
                <Button variant="success" loading={busy} onClick={() => checkoutBundle(lastBundleId)}>Checkout Bundle (simulated)</Button>
              </div>
            ) : null}
          </div>

          {saved.length ? (
            <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-text-primary">Your saved bundles</h2>
              {saved.map((b) => (
                <div key={b.id} className="flex items-center gap-2 rounded bg-bg-raised px-3 py-2 text-[13px]">
                  <span className="flex-1 min-w-0"><span className="block truncate font-medium text-text-primary">{b.name}</span><span className="text-text-muted">{b.gameCount} games · −{b.discountPct}% · {fmtPrice(b.totalCents)}</span></span>
                  <Button size="sm" variant="secondary" loading={busy} onClick={() => checkoutBundle(b.id)}>Buy</Button>
                </div>
              ))}
            </div>
          ) : null}
        </aside>
      </div>
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}
