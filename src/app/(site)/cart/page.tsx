"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, fmtPrice } from "@/lib/api-client";
import type { CartView } from "@/lib/domain/types";
import { GameArt } from "@/components/GameArt";
import { Badge, Button, EmptyState, ErrorState, Input, Skeleton, Toasts, useToasts } from "@/components/ui/primitives";
import { TrashIcon, WalletIcon } from "@/components/icons";

export default function CartPage() {
  const router = useRouter();
  const toasts = useToasts();
  const [cart, setCart] = useState<CartView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState<"wallet" | "card">("card");
  const [card, setCard] = useState("4242 4242 4242 4242");
  const [busy, setBusy] = useState(false);
  const [wallet, setWallet] = useState<number | null>(null);
  const [done, setDone] = useState<{ orderId: string; totalCents: number; items: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [c, me] = await Promise.all([
      apiFetch<CartView>("/api/cart"),
      apiFetch<{ user: { walletCents: number } | null }>("/api/auth/me"),
    ]);
    if (c.ok) setCart(c.data);
    else setError(c.error.message);
    if (me.ok && me.data.user) setWallet(me.data.user.walletCents);
    setLoading(false);
  }, []);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function remove(gameId: string) {
    const r = await apiFetch<CartView>(`/api/cart/items?gameId=${gameId}`, { method: "DELETE" });
    if (r.ok) setCart(r.data);
    else toasts.err(r.error.message);
  }
  async function checkout() {
    setBusy(true);
    const r = await apiFetch<{ orderId: string; totalCents: number; items: number }>("/api/cart/checkout", {
      method: "POST",
      body: JSON.stringify(method === "card" ? { method, cardNumber: card } : { method }),
    });
    setBusy(false);
    if (r.ok) { setDone(r.data); toasts.ok("Purchase complete (simulated) — games added to your library"); }
    else toasts.err(r.error.message);
  }
  async function topup() {
    const r = await apiFetch<{ walletCents: number }>("/api/auth/wallet/topup", { method: "POST", body: JSON.stringify({ amountCents: 5000 }) });
    if (r.ok) { setWallet(r.data.walletCents); toasts.ok("Wallet topped up $50.00 (simulated)"); }
    else toasts.err(r.error.message);
  }

  if (loading) return <div className="flex flex-col gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (done) return (
    <div className="mx-auto max-w-lg rounded-lg border border-success/40 bg-bg-panel p-8 text-center flex flex-col items-center gap-3">
      <p className="text-xl font-bold text-text-primary">Purchase complete</p>
      <p className="text-sm text-text-secondary">Order {done.orderId.slice(0, 8)}… · {done.items} game(s) · {fmtPrice(done.totalCents)} (simulated — no real charge)</p>
      <div className="flex gap-2">
        <Button onClick={() => router.push("/library")}>Go to Library</Button>
        <Button variant="secondary" onClick={() => router.push("/store")}>Keep Browsing</Button>
      </div>
    </div>
  );
  if (!cart || !cart.items.length) return <EmptyState title="Your cart is empty" body="Add games from the store or your wishlist. Purchases are simulated with test cards." action={<Button onClick={() => router.push("/store")}>Browse the Store</Button>} />;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-text-primary">Your Shopping Cart</h1>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-2">
          {cart.items.map((i) => (
            <div key={i.id} className="flex items-center gap-3 rounded bg-bg-panel border border-border-subtle p-3">
              <Link href={`/games/${i.slug}`} className="shrink-0"><GameArt title={i.title} hue1={i.hue1} hue2={i.hue2} className="h-14 w-32 rounded" small /></Link>
              <div className="min-w-0 flex-1">
                <Link href={`/games/${i.slug}`} className="text-sm font-semibold text-text-primary hover:text-accent">{i.title}</Link>
                <p className="text-xs text-text-muted">{i.discountPct > 0 ? <span><span className="line-through">{fmtPrice(i.priceCents)}</span> <span className="text-discount font-semibold">-{i.discountPct}%</span></span> : "Full price"}</p>
              </div>
              <span className="text-sm font-semibold text-text-primary">{fmtPrice(i.effectiveCents)}</span>
              <Button variant="ghost" size="sm" onClick={() => remove(i.gameId)} aria-label={`Remove ${i.title} from cart`}><TrashIcon size={16} /></Button>
            </div>
          ))}
        </div>
        <aside className="flex flex-col gap-4">
          <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-2 text-sm">
            <div className="flex justify-between"><span className="text-text-secondary">Subtotal</span><span className="text-text-primary">{fmtPrice(cart.subtotalCents)}</span></div>
            {cart.savingsCents > 0 ? <div className="flex justify-between"><span className="text-text-secondary">Sale savings</span><span className="text-discount">-{fmtPrice(cart.savingsCents)}</span></div> : null}
            <div className="flex justify-between border-t border-border-subtle pt-2 text-base font-bold"><span className="text-text-primary">Total</span><span className="text-text-primary">{fmtPrice(cart.totalCents)}</span></div>
          </div>
          <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-text-primary">Payment <Badge className="ml-1">simulated</Badge></h2>
            <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input type="radio" name="pay" checked={method === "wallet"} onChange={() => setMethod("wallet")} className="accent-accent-strong" />
              <WalletIcon size={16} /> Wallet balance {wallet !== null ? `(${fmtPrice(wallet)})` : ""}
            </label>
            {method === "wallet" ? <Button variant="secondary" size="sm" onClick={topup}>Top up $50 (simulated)</Button> : null}
            <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input type="radio" name="pay" checked={method === "card"} onChange={() => setMethod("card")} className="accent-accent-strong" /> Test card
            </label>
            {method === "card" ? <Input name="card" label="Card number" value={card} onChange={(e) => setCard(e.target.value)} hint="Simulated test card — use 4242 4242 4242 4242" /> : null}
            <Button loading={busy} onClick={checkout}>Purchase (simulated)</Button>
            <p className="text-[11px] text-text-muted">No real payment is processed. Games are granted to your library instantly.</p>
          </div>
        </aside>
      </div>
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}
