"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, fmtPrice } from "@/lib/api-client";
import type { WishlistView } from "@/lib/domain/types";
import { GameArt, PriceBlock } from "@/components/GameArt";
import { Badge, Button, EmptyState, ErrorState, Skeleton, Toasts, useToasts } from "@/components/ui/primitives";
import { CartIcon, TrashIcon } from "@/components/icons";

export default function WishlistPage() {
  const router = useRouter();
  const toasts = useToasts();
  const [items, setItems] = useState<WishlistView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const me = await apiFetch<{ user: unknown }>("/api/auth/me");
    if (me.ok && !me.data.user) { setAuthed(false); setLoading(false); return; }
    setAuthed(true);
    const r = await apiFetch<WishlistView[]>("/api/wishlist");
    if (r.ok) setItems(r.data);
    else setError(r.error.message);
    setLoading(false);
  }, []);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function remove(gameId: string) {
    const r = await apiFetch<WishlistView[]>(`/api/wishlist/items?gameId=${gameId}`, { method: "DELETE" });
    if (r.ok) { setItems(r.data); toasts.ok("Removed from wishlist"); }
    else toasts.err(r.error.message);
  }
  async function toCart(item: WishlistView) {
    const r = await apiFetch(`/api/cart/items`, { method: "POST", body: JSON.stringify({ gameId: item.gameId }) });
    if (r.ok) { toasts.ok("Moved to cart"); router.push("/cart"); }
    else toasts.err(r.error.message);
  }

  if (authed === false) return <EmptyState title="Sign in to see your wishlist" body="Track price drops on games you want." action={<Button onClick={() => router.push("/login")}>Sign In</Button>} />;
  if (loading) return <div className="flex flex-col gap-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!items.length) return <EmptyState title="Your wishlist is empty" body="Tap the heart on any game to track it here — we'll flag price drops." action={<Button onClick={() => router.push("/store")}>Browse the Store</Button>} />;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-text-primary">Your Wishlist</h1>
      <p className="text-sm text-text-secondary">Price-drop watch: games cheaper than when you wishlisted them are flagged.</p>
      <div className="flex flex-col gap-2">
        {items.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center gap-3 rounded bg-bg-panel border border-border-subtle p-3">
            <Link href={`/games/${i.slug}`} className="shrink-0"><GameArt title={i.title} hue1={i.hue1} hue2={i.hue2} className="h-14 w-32 rounded" small /></Link>
            <div className="min-w-0 flex-1">
              <Link href={`/games/${i.slug}`} className="text-sm font-semibold text-text-primary hover:text-accent">{i.title}</Link>
              <p className="text-xs text-text-muted">{i.genre} · wishlisted at {fmtPrice(i.priceAtAddCents)}</p>
            </div>
            {i.priceDropped ? <Badge tone="discount">Price dropped</Badge> : null}
            <PriceBlock priceCents={i.priceCents} discountPct={i.discountPct} effectiveCents={i.effectiveCents} />
            <div className="flex gap-1.5">
              <Button size="sm" onClick={() => toCart(i)}><CartIcon size={14} /> Add to Cart</Button>
              <Button size="sm" variant="ghost" onClick={() => remove(i.gameId)} aria-label={`Remove ${i.title} from wishlist`}><TrashIcon size={15} /></Button>
            </div>
          </div>
        ))}
      </div>
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}
