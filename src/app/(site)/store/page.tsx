"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { GameSummary } from "@/lib/domain/types";
import { GameCard, GameRow } from "@/components/GameCard";
import { GameArt, PriceBlock } from "@/components/GameArt";
import { Badge, Button, EmptyState, ErrorState, Select, Skeleton, Tag } from "@/components/ui/primitives";
import { ChevronLeftIcon, ChevronRightIcon, ClockIcon, FlameIcon, SearchIcon, SparkleIcon } from "@/components/icons";

type FeaturedResp = { featured: GameSummary[]; genres: string[]; tags: string[] };
type SaleInfo = { name: string; endsAt: string };

function useSaleCountdown(): { label: string; sale: SaleInfo } {
  const sale = useMemo<SaleInfo>(() => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 23, 59, 59);
    return { name: "Forge Winter Sale", endsAt: end.toISOString() };
  }, []);
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, new Date(sale.endsAt).getTime() - Date.now());
      const d = Math.floor(diff / 86400000); const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000); const s = Math.floor((diff % 60000) / 1000);
      setLabel(`${d}d ${h}h ${m}m ${s}s`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [sale.endsAt]);
  return { label, sale };
}

function FeaturedCarousel({ games }: { games: GameSummary[] }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (games.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % games.length), 6000);
    return () => clearInterval(t);
  }, [games.length]);
  const g = games[idx];
  if (!g) return null;
  return (
    <section aria-label="Featured games" className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel">
      <div className="grid md:grid-cols-[1fr_280px]">
        <Link href={`/games/${g.slug}`} className="relative block min-h-[280px]">
          <GameArt title={g.title} hue1={g.hue1} hue2={g.hue2} className="absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-16">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">Featured &amp; Recommended</p>
            <h2 className="mt-1 text-3xl font-bold text-white">{g.title}</h2>
            <p className="mt-1 text-sm text-text-secondary">{g.genre} · {g.developer} · {g.ratingPct}% positive ({g.reviewCount} reviews)</p>
          </div>
        </Link>
        <div className="flex flex-col gap-2 p-3">
          <div className="flex items-center justify-between px-1">
            <PriceBlock priceCents={g.priceCents} discountPct={g.discountPct} effectiveCents={g.effectiveCents} large />
            <div className="flex gap-1">
              <button aria-label="Previous featured" onClick={() => setIdx((idx - 1 + games.length) % games.length)} className="rounded bg-bg-hover p-1.5 text-text-primary hover:bg-bg-active cursor-pointer"><ChevronLeftIcon size={16} /></button>
              <button aria-label="Next featured" onClick={() => setIdx((idx + 1) % games.length)} className="rounded bg-bg-hover p-1.5 text-text-primary hover:bg-bg-active cursor-pointer"><ChevronRightIcon size={16} /></button>
            </div>
          </div>
          {games.map((f, i) => (
            <button key={f.id} onClick={() => setIdx(i)} aria-pressed={i === idx} className={`flex items-center gap-2 rounded p-1.5 text-left transition-colors cursor-pointer ${i === idx ? "bg-bg-hover ring-1 ring-accent/60" : "hover:bg-bg-hover/60"}`}>
              <GameArt title={f.title} hue1={f.hue1} hue2={f.hue2} className="h-10 w-24 shrink-0 rounded" small />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-text-primary">{f.title}</span>
                <span className="block text-[11px] text-text-muted">{f.genre}</span>
              </span>
              {f.discountPct > 0 ? <Badge tone="discount" className="ml-auto">-{f.discountPct}%</Badge> : null}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function StoreInner() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") ?? "";
  const genre = params.get("genre") ?? "";
  const tag = params.get("tag") ?? "";
  const sort = params.get("sort") ?? "rating";
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const [featured, setFeatured] = useState<GameSummary[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [items, setItems] = useState<GameSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState(q);
  const { label, sale } = useSaleCountdown();
  const limit = 12;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const loadFeatured = useCallback(async () => {
    const r = await apiFetch<FeaturedResp>("/api/games/featured?limit=6");
    if (r.ok) { setFeatured(r.data.featured); setGenres(r.data.genres); setTags(r.data.tags); }
  }, []);
  const loadList = useCallback(async () => {
    setLoading(true); setError(null);
    const qs = new URLSearchParams({ sort, page: String(page), limit: String(limit) });
    if (q) qs.set("q", q);
    if (genre) qs.set("genre", genre);
    if (tag) qs.set("tag", tag);
    const r = await apiFetch<GameSummary[]>(`/api/games?${qs}`);
    if (r.ok) { setItems(r.data); setTotal(Number(r.meta?.total ?? r.data.length)); }
    else setError(r.error.message);
    setLoading(false);
  }, [q, genre, tag, sort, page]);
  useEffect(() => { const t = setTimeout(() => { loadFeatured(); }, 0); return () => clearTimeout(t); }, [loadFeatured]);
  useEffect(() => { const t = setTimeout(() => { loadList(); }, 0); return () => clearTimeout(t); }, [loadList]);
  useEffect(() => { const t = setTimeout(() => { setSearchText(q); }, 0); return () => clearTimeout(t); }, [q]);

  function go(next: Record<string, string | number | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) { if (v === null || v === "") sp.delete(k); else sp.set(k, String(v)); }
    if (!("page" in next)) sp.delete("page");
    router.push(`/store?${sp}`);
  }
  const deals = useMemo(() => [...items].filter((g) => g.discountPct > 0).sort((a, b) => b.discountPct - a.discountPct).slice(0, 4), [items]);
  const isHome = !q && !genre && !tag && page === 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-accent/30 bg-gradient-to-r from-bg-raised to-bg-panel px-4 py-3">
        <SparkleIcon size={20} className="text-accent" />
        <p className="text-sm"><span className="font-bold text-text-primary">{sale.name}</span> <span className="text-text-secondary">— up to 75% off, simulated prices.</span></p>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded bg-bg-header px-2.5 py-1 text-[13px] font-mono text-accent" aria-label={`Sale ends in ${label}`}><ClockIcon size={14} /> Ends in {label || "…"}</span>
      </div>

      {isHome && featured.length ? <FeaturedCarousel games={featured} /> : null}

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside aria-label="Store filters" className="flex flex-col gap-4">
          <form onSubmit={(e) => { e.preventDefault(); go({ q: searchText.trim() || null }); }} className="relative">
            <label htmlFor="store-search" className="sr-only">Search games</label>
            <SearchIcon size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input id="store-search" value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search games…" className="h-9 w-full rounded bg-bg-input pl-8 pr-3 text-sm text-white placeholder:text-text-muted outline-none focus:ring-2 focus:ring-accent" />
          </form>
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">Genre</h3>
            <div className="flex flex-wrap gap-1.5">
              <Tag active={!genre} onClick={() => go({ genre: null })}>All</Tag>
              {genres.map((g) => <Tag key={g} active={genre === g} onClick={() => go({ genre: g })}>{g}</Tag>)}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">Popular tags</h3>
            <div className="flex flex-wrap gap-1.5">
              {tags.slice(0, 18).map((t) => <Tag key={t} active={tag === t} onClick={() => go({ tag: tag === t ? null : t })}>{t}</Tag>)}
            </div>
          </div>
          <div className="rounded bg-bg-panel border border-border-subtle p-3 text-xs text-text-secondary">
            <p className="font-semibold text-text-primary mb-1">Creative tools</p>
            <Link href="/backlog" className="block py-0.5 hover:text-accent">Backlog Planner — goals &amp; progress</Link>
            <Link href="/bundles" className="block py-0.5 hover:text-accent">Bundle Builder — tier discounts</Link>
            <Link href="/community" className="block py-0.5 hover:text-accent">Community activity feed</Link>
          </div>
        </aside>

        <section aria-label="Games">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold text-text-primary">{q ? `Results for “${q}”` : genre ? genre : tag ? `Tag: ${tag}` : "Browse Games"}</h1>
            <span className="text-sm text-text-muted">{total} games</span>
            <div className="ml-auto w-44">
              <Select label="" name="sort" value={sort} onChange={(e) => go({ sort: e.target.value })} aria-label="Sort games">
                <option value="rating">Top Rated</option>
                <option value="discount">Biggest Discount</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="release">Newest</option>
                <option value="title">Title A–Z</option>
              </Select>
            </div>
          </div>

          {isHome && deals.length ? (
            <div className="mb-6">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-text-secondary"><FlameIcon size={16} className="text-accent" /> Special Offers</h2>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {deals.map((g) => <GameCard key={g.id} game={g} />)}
              </div>
            </div>
          ) : null}

          {loading ? (
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3" aria-label="Loading games">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[16/10]" />)}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={loadList} />
          ) : !items.length ? (
            <EmptyState title="No games found" body="Try a different search term or clear the filters." action={<Button variant="secondary" size="sm" onClick={() => router.push("/store")}>Clear filters</Button>} />
          ) : (
            <div className="flex flex-col gap-2">
              {items.map((g) => <GameRow key={g.id} game={g} />)}
            </div>
          )}

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="mt-5 flex items-center justify-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => go({ page: page - 1 })}><ChevronLeftIcon size={14} /> Prev</Button>
              <span className="text-sm text-text-secondary">Page {page} of {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => go({ page: page + 1 })}>Next <ChevronRightIcon size={14} /></Button>
            </nav>
          ) : null}
        </section>
      </div>
    </div>
  );
}
export default function StorePage() {
  return <Suspense fallback={<div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-[16/10]" />)}</div>}><StoreInner /></Suspense>;
}
