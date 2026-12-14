"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, fmtPrice } from "@/lib/api-client";
import type { GameDetail, ReviewView } from "@/lib/domain/types";
import { GameArt, PriceBlock, Sparkline, fmtPlaytime, timeAgo } from "@/components/GameArt";
import { Avatar, Badge, Button, EmptyState, ErrorState, Skeleton, Tabs, Textarea, Toasts, useToasts } from "@/components/ui/primitives";
import { CheckIcon, HeartFilledIcon, HeartIcon, ThumbsDownIcon, ThumbsUpIcon, TrophyIcon } from "@/components/icons";
import { cn } from "@/components/ui/cn";

type Detail = GameDetail & { owned: boolean; wishlisted: boolean; inCart: boolean };
type Discussion = { id: string; username: string; title: string; body: string; createdAt: string | null };

function GameDetailInner() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const toasts = useToasts();
  const [game, setGame] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<ReviewView[]>([]);
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [tab, setTab] = useState("about");
  const [shot, setShot] = useState(0);
  const [busy, setBusy] = useState(false);
  const [reviewBody, setReviewBody] = useState("");
  const [recommend, setRecommend] = useState(true);
  const [discTitle, setDiscTitle] = useState("");
  const [discBody, setDiscBody] = useState("");
  const [authed, setAuthed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await apiFetch<Detail>(`/api/games/${params.slug}`);
    if (!r.ok) { setError(r.error.message); setLoading(false); return; }
    setGame(r.data);
    const [rev, disc, me] = await Promise.all([
      apiFetch<ReviewView[]>(`/api/games/${params.slug}/reviews?limit=20`),
      apiFetch<Discussion[]>(`/api/community/discussions?gameId=${r.data.id}&limit=20`),
      apiFetch<{ user: unknown }>("/api/auth/me"),
    ]);
    if (rev.ok) setReviews(rev.data);
    if (disc.ok) setDiscussions(disc.data);
    if (me.ok) setAuthed(!!me.data.user);
    setLoading(false);
  }, [params.slug]);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function addToCart() {
    if (!game) return;
    setBusy(true);
    const r = await apiFetch(`/api/cart/items`, { method: "POST", body: JSON.stringify({ gameId: game.id }) });
    setBusy(false);
    if (r.ok) { toasts.ok("Added to cart"); setGame({ ...game, inCart: true }); }
    else toasts.err(r.error.message);
  }
  async function toggleWishlist() {
    if (!game) return;
    setBusy(true);
    const r = game.wishlisted
      ? await apiFetch(`/api/wishlist/items?gameId=${game.id}`, { method: "DELETE" })
      : await apiFetch(`/api/wishlist/items`, { method: "POST", body: JSON.stringify({ gameId: game.id }) });
    setBusy(false);
    if (r.ok) { setGame({ ...game, wishlisted: !game.wishlisted }); toasts.ok(game.wishlisted ? "Removed from wishlist" : "Added to wishlist"); }
    else toasts.err(r.error.message);
  }
  async function submitReview() {
    if (!game || !reviewBody.trim()) { toasts.err("Write a review first"); return; }
    setBusy(true);
    const r = await apiFetch(`/api/games/${game.slug}/reviews`, { method: "POST", body: JSON.stringify({ recommend, body: reviewBody.trim() }) });
    setBusy(false);
    if (r.ok) { toasts.ok("Review posted"); setReviewBody(""); load(); }
    else toasts.err(r.error.message);
  }
  async function vote(id: string) {
    const r = await apiFetch<{ voted: boolean }>(`/api/reviews/${id}/helpful`, { method: "POST" });
    if (r.ok) setReviews((rs) => rs.map((x) => x.id === id ? { ...x, voted: r.data.voted, helpfulCount: x.helpfulCount + (r.data.voted ? 1 : -1) } : x));
    else toasts.err(r.error.message);
  }
  async function submitDiscussion() {
    if (!game || !discTitle.trim() || !discBody.trim()) { toasts.err("Title and body are required"); return; }
    const r = await apiFetch(`/api/community/discussions`, { method: "POST", body: JSON.stringify({ title: discTitle.trim(), body: discBody.trim(), gameId: game.id }) });
    if (r.ok) { toasts.ok("Discussion posted"); setDiscTitle(""); setDiscBody(""); load(); }
    else toasts.err(r.error.message);
  }

  if (loading) return <div className="flex flex-col gap-4"><Skeleton className="h-10 w-1/2" /><div className="grid gap-4 lg:grid-cols-[1fr_340px]"><Skeleton className="aspect-video" /><Skeleton className="h-64" /></div></div>;
  if (error || !game) return <ErrorState message={error ?? "Game not found"} onRetry={load} />;

  const shots = game.screenshots.length ? game.screenshots : [{ label: game.title, hue1: game.hue1, hue2: game.hue2 }];
  const cur = shots[Math.min(shot, shots.length - 1)];
  const atLowest = game.priceHistory.length > 1 && game.lowestCents === game.effectiveCents && game.discountPct > 0;

  return (
    <div className="sf-fade flex flex-col gap-5">
      <nav aria-label="Breadcrumb" className="text-[13px] text-text-muted">
        <Link href="/store" className="hover:text-accent">Store</Link> <span aria-hidden>›</span> <span className="text-text-secondary">{game.genre}</span> <span aria-hidden>›</span> <span className="text-text-primary">{game.title}</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold text-text-primary">{game.title}</h1>
        {game.reviewCount > 0 ? <Badge tone="accent">{game.ratingPct}% of {game.reviewCount} reviews positive</Badge> : <Badge>No reviews yet</Badge>}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4 min-w-0">
          <div className="overflow-hidden rounded-lg border border-border-subtle">
            <GameArt title={cur.label} hue1={cur.hue1} hue2={cur.hue2} className="aspect-video w-full" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Screenshots">
            {shots.map((s, i) => (
              <button key={i} role="tab" aria-selected={shot === i} onClick={() => setShot(i)} className={cn("shrink-0 overflow-hidden rounded border-2 transition-all cursor-pointer", shot === i ? "border-accent" : "border-transparent opacity-70 hover:opacity-100")}>
                <GameArt title={s.label} hue1={s.hue1} hue2={s.hue2} className="h-16 w-32" small />
              </button>
            ))}
          </div>

          <Tabs tabs={[{ id: "about", label: "About" }, { id: "reviews", label: `Reviews (${reviews.length})` }, { id: "discussions", label: `Discussions (${discussions.length})` }]} active={tab} onChange={setTab} />

          {tab === "about" ? (
            <div className="flex flex-col gap-5">
              <section aria-label="About this game">
                <h2 className="mb-2 text-base font-semibold text-text-primary">About This Game</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-text-secondary">{game.about}</p>
              </section>
              <section aria-label="System requirements" className="rounded bg-bg-panel border border-border-subtle p-4">
                <h2 className="mb-3 text-sm font-semibold text-text-primary">System Requirements <Badge className="ml-1">simulated</Badge></h2>
                <dl className="grid gap-2 text-[13px] sm:grid-cols-2">
                  {([["OS", game.systemReq.os], ["Processor", game.systemReq.processor], ["Memory", game.systemReq.memory], ["Graphics", game.systemReq.graphics], ["Storage", game.systemReq.storage]] as const).map(([k, v]) => (
                    <div key={k}><dt className="text-text-muted">{k}</dt><dd className="text-text-secondary">{v}</dd></div>
                  ))}
                </dl>
              </section>
              {game.achievements.length ? (
                <section aria-label="Achievements">
                  <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-text-primary"><TrophyIcon size={18} className="text-accent" /> Achievements ({game.achievements.length})</h2>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {game.achievements.map((a) => (
                      <div key={a.key} className="flex gap-3 rounded bg-bg-panel border border-border-subtle p-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-bg-hover text-accent"><TrophyIcon size={20} /></span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-text-primary">{a.name}</p>
                          <p className="text-xs text-text-secondary">{a.description}</p>
                          <p className="mt-0.5 text-[11px] text-text-muted">{a.rarityPct}% of players unlock this</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          ) : null}

          {tab === "reviews" ? (
            <div className="flex flex-col gap-4">
              {authed ? (
                <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-3">
                  <h3 className="text-sm font-semibold text-text-primary">Write a review</h3>
                  <div className="flex gap-2">
                    <Button variant={recommend ? "success" : "secondary"} size="sm" onClick={() => setRecommend(true)}><ThumbsUpIcon size={15} /> Recommend</Button>
                    <Button variant={!recommend ? "danger" : "secondary"} size="sm" onClick={() => setRecommend(false)}><ThumbsDownIcon size={15} /> Not Recommended</Button>
                  </div>
                  <Textarea name="review-body" value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} placeholder="What did you think of this game?" rows={3} />
                  <div><Button size="sm" loading={busy} onClick={submitReview}>Post Review</Button></div>
                </div>
              ) : (
                <p className="text-sm text-text-secondary"><Link href="/login" className="text-accent hover:underline">Sign in</Link> to write a review.</p>
              )}
              {!reviews.length ? <EmptyState title="No reviews yet" body="Be the first to share your take on this game." /> : reviews.map((r) => (
                <article key={r.id} className="rounded bg-bg-panel border border-border-subtle p-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar username={r.username} color={200} size={32} />
                    <div>
                      <Link href={`/profile/${r.username}`} className="text-sm font-medium text-accent hover:underline">{r.username}</Link>
                      <p className="text-[11px] text-text-muted">{fmtPlaytime(r.playtimeMinutes)} on record · {timeAgo(r.createdAt)}</p>
                    </div>
                    <span className={cn("ml-auto inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold", r.recommend ? "bg-discount-bg text-discount" : "bg-danger/20 text-danger")}>
                      {r.recommend ? <ThumbsUpIcon size={13} /> : <ThumbsDownIcon size={13} />} {r.recommend ? "Recommended" : "Not Recommended"}
                    </span>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-text-secondary">{r.body}</p>
                  <button onClick={() => vote(r.id)} aria-pressed={r.voted} className={cn("mt-3 inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs transition-colors cursor-pointer", r.voted ? "bg-accent-strong text-white" : "bg-bg-hover text-text-secondary hover:text-text-primary")}>
                    <ThumbsUpIcon size={13} /> Helpful ({r.helpfulCount})
                  </button>
                </article>
              ))}
            </div>
          ) : null}

          {tab === "discussions" ? (
            <div className="flex flex-col gap-4">
              {authed ? (
                <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-3">
                  <h3 className="text-sm font-semibold text-text-primary">Start a discussion</h3>
                  <input aria-label="Discussion title" value={discTitle} onChange={(e) => setDiscTitle(e.target.value)} placeholder="Title" className="h-9 rounded bg-bg-input px-3 text-sm text-white placeholder:text-text-muted outline-none focus:ring-2 focus:ring-accent" />
                  <Textarea name="disc-body" value={discBody} onChange={(e) => setDiscBody(e.target.value)} placeholder="Share your thoughts…" rows={3} />
                  <div><Button size="sm" onClick={submitDiscussion}>Post Discussion</Button></div>
                </div>
              ) : null}
              {!discussions.length ? <EmptyState title="No discussions yet" body="Start the conversation about this game." /> : discussions.map((d) => (
                <article key={d.id} className="rounded bg-bg-panel border border-border-subtle p-4">
                  <h3 className="text-sm font-semibold text-text-primary">{d.title}</h3>
                  <p className="mt-0.5 text-[11px] text-text-muted">by <Link href={`/profile/${d.username}`} className="text-accent hover:underline">{d.username}</Link> · {timeAgo(d.createdAt)}</p>
                  <p className="mt-2 whitespace-pre-line text-sm text-text-secondary">{d.body}</p>
                </article>
              ))}
            </div>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-lg border border-border-subtle">
            <GameArt title={game.title} hue1={game.hue1} hue2={game.hue2} className="aspect-[16/9]" />
          </div>
          <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <PriceBlock priceCents={game.priceCents} discountPct={game.discountPct} effectiveCents={game.effectiveCents} large />
              {atLowest ? <Badge tone="discount">Lowest ever</Badge> : null}
            </div>
            {game.owned ? (
              <>
                <p className="flex items-center gap-1.5 text-sm text-discount"><CheckIcon size={16} /> In your library</p>
                <Button variant="success" onClick={() => router.push("/library")}>Go to Library</Button>
              </>
            ) : game.inCart ? (
              <Button variant="secondary" onClick={() => router.push("/cart")}>View Cart</Button>
            ) : (
              <Button loading={busy} onClick={addToCart}>Add to Cart</Button>
            )}
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" className="flex-1" onClick={toggleWishlist} aria-pressed={game.wishlisted}>
                {game.wishlisted ? <HeartFilledIcon size={15} className="text-danger" /> : <HeartIcon size={15} />} {game.wishlisted ? "Wishlisted" : "Wishlist"}
              </Button>
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => router.push(`/backlog?game=${game.id}`)}>+ Backlog</Button>
            </div>
            <p className="text-[11px] text-text-muted">Simulated purchase — no real charge. Test card 4242 4242 4242 4242 at checkout.</p>
          </div>
          <dl className="rounded bg-bg-panel border border-border-subtle p-4 text-[13px] flex flex-col gap-2">
            <div className="flex justify-between"><dt className="text-text-muted">Release Date</dt><dd className="text-text-secondary">{game.releaseDate ? new Date(game.releaseDate).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Developer</dt><dd className="text-text-secondary">{game.developer}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Publisher</dt><dd className="text-text-secondary">{game.publisher}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Genre</dt><dd><Link href={`/store?genre=${encodeURIComponent(game.genre)}`} className="text-accent hover:underline">{game.genre}</Link></dd></div>
          </dl>
          <div className="rounded bg-bg-panel border border-border-subtle p-4">
            <h3 className="mb-1 text-sm font-semibold text-text-primary">Price History</h3>
            <Sparkline points={game.priceHistory} />
            <p className="mt-1 text-xs text-text-muted">Lowest recorded: {fmtPrice(game.lowestCents)} · Current: {fmtPrice(game.effectiveCents)}</p>
          </div>
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">Popular tags</h3>
            <div className="flex flex-wrap gap-1.5">
              {game.tags.map((t) => <Link key={t} href={`/store?tag=${encodeURIComponent(t)}`} className="rounded-full bg-bg-hover px-3 py-1 text-xs text-text-secondary hover:text-text-primary hover:bg-bg-active">{t}</Link>)}
            </div>
          </div>
        </aside>
      </div>
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}

export default function GameDetailPage() {
  return <Suspense fallback={<Skeleton className="h-64" />}><GameDetailInner /></Suspense>;
}
