"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { LibraryView } from "@/lib/domain/types";
import { GameArt, fmtPlaytime, timeAgo } from "@/components/GameArt";
import { Badge, Button, EmptyState, ErrorState, Modal, Select, Skeleton, Toasts, useToasts } from "@/components/ui/primitives";
import { DownloadIcon, PlayIcon, SearchIcon, TrashIcon, TrophyIcon, XIcon } from "@/components/icons";
import { cn } from "@/components/ui/cn";

export default function LibraryPage() {
  const router = useRouter();
  const toasts = useToasts();
  const [items, setItems] = useState<LibraryView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [installedOnly, setInstalledOnly] = useState(false);
  const [sort, setSort] = useState("recent");
  const [detail, setDetail] = useState<LibraryView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const me = await apiFetch<{ user: unknown }>("/api/auth/me");
    if (me.ok && !me.data.user) { setAuthed(false); setLoading(false); return; }
    setAuthed(true);
    const qs = new URLSearchParams({ sort });
    if (q.trim()) qs.set("q", q.trim());
    if (installedOnly) qs.set("installed", "1");
    const r = await apiFetch<LibraryView[]>(`/api/library?${qs}`);
    if (r.ok) setItems(r.data);
    else setError(r.error.message);
    setLoading(false);
  }, [q, installedOnly, sort]);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function act(item: LibraryView, path: string, body?: unknown, okMsg?: string) {
    setBusyId(item.id);
    const r = await apiFetch<LibraryView>(`/api/library/${item.gameId}/${path}`, { method: "POST", body: body ? JSON.stringify(body) : undefined });
    setBusyId(null);
    if (r.ok) {
      setItems((xs) => xs.map((x) => x.id === item.id ? r.data : x));
      if (detail?.id === item.id) setDetail(r.data);
      if (okMsg) toasts.ok(okMsg);
    } else toasts.err(r.error.message);
  }
  async function unlock(item: LibraryView, key: string) {
    setBusyId(item.id + key);
    const r = await apiFetch<LibraryView>(`/api/library/${item.gameId}/achievements/${key}/unlock`, { method: "POST" });
    setBusyId(null);
    if (r.ok) { setItems((xs) => xs.map((x) => x.id === item.id ? r.data : x)); setDetail(r.data); toasts.ok("Achievement unlocked (simulated)"); }
    else toasts.err(r.error.message);
  }
  async function remove(item: LibraryView) {
    const r = await apiFetch(`/api/library/${item.gameId}`, { method: "DELETE" });
    if (r.ok) { setItems((xs) => xs.filter((x) => x.id !== item.id)); setDetail(null); toasts.ok("Removed from library view"); }
    else toasts.err(r.error.message);
  }

  if (authed === false) return <EmptyState title="Sign in to see your library" body="Your games, installs and achievements live here." action={<Button onClick={() => router.push("/login")}>Sign In</Button>} />;
  if (loading) return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[16/10]" />)}</div>;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-text-primary">Your Library</h1>
        <span className="text-sm text-text-muted">{items.length} games</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <label htmlFor="lib-search" className="sr-only">Search library</label>
            <SearchIcon size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input id="lib-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search library…" className="h-9 w-48 rounded bg-bg-input pl-8 pr-3 text-sm text-white placeholder:text-text-muted outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <label className="flex items-center gap-1.5 text-[13px] text-text-secondary cursor-pointer">
            <input type="checkbox" checked={installedOnly} onChange={(e) => setInstalledOnly(e.target.checked)} className="h-4 w-4 accent-accent-strong" /> Installed only
          </label>
          <div className="w-40"><Select name="lib-sort" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort library">
            <option value="recent">Recently Played</option><option value="playtime">Most Playtime</option><option value="title">Title A–Z</option>
          </Select></div>
        </div>
      </div>

      {!items.length ? (
        <EmptyState title="No games in your library yet" body="Buy a game in the simulated store and it will appear here, ready to install." action={<Button onClick={() => router.push("/store")}>Browse the Store</Button>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const pct = item.achievementTotal ? Math.round((item.unlockedKeys.length / item.achievementTotal) * 100) : 0;
            return (
              <article key={item.id} className="overflow-hidden rounded bg-bg-panel border border-border-subtle flex flex-col">
                <button onClick={() => setDetail(item)} className="block text-left cursor-pointer" aria-label={`View ${item.title} details`}>
                  <GameArt title={item.title} hue1={item.hue1} hue2={item.hue2} className="aspect-[16/8]" small />
                </button>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/games/${item.slug}`} className="text-sm font-semibold text-text-primary hover:text-accent leading-tight">{item.title}</Link>
                    {item.source === "family" ? <Badge tone="accent">Shared</Badge> : null}
                  </div>
                  <p className="text-xs text-text-muted">{fmtPlaytime(item.playtimeMinutes)} played{item.lastPlayedAt ? ` · ${timeAgo(item.lastPlayedAt)}` : ""}</p>
                  {item.achievementTotal > 0 ? (
                    <div>
                      <div className="flex justify-between text-[11px] text-text-secondary"><span className="inline-flex items-center gap-1"><TrophyIcon size={12} /> {item.unlockedKeys.length}/{item.achievementTotal}</span><span>{pct}%</span></div>
                      <div className="mt-1 h-1.5 rounded bg-bg-hover overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Achievement progress"><div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
                    </div>
                  ) : null}
                  <div className="mt-auto flex gap-1.5 pt-1">
                    {item.installed ? (
                      <>
                        <Button size="sm" variant="success" className="flex-1" loading={busyId === item.id} onClick={() => act(item, "play", { minutes: 30 }, "Played 30 minutes (simulated)") }><PlayIcon size={14} /> Play</Button>
                        <Button size="sm" variant="secondary" onClick={() => act(item, "uninstall", undefined, "Uninstalled (simulated)")} aria-label={`Uninstall ${item.title}`}><TrashIcon size={15} /></Button>
                      </>
                    ) : (
                      <Button size="sm" className="flex-1" loading={busyId === item.id} onClick={() => act(item, "install", undefined, "Installed (simulated)")}><DownloadIcon size={14} /> Install</Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.title ?? ""}>
        {detail ? (
          <div className="flex flex-col gap-4">
            <GameArt title={detail.title} hue1={detail.hue1} hue2={detail.hue2} className="aspect-[16/7] rounded" />
            <div className="flex flex-wrap gap-2 text-[13px] text-text-secondary">
              <span>{fmtPlaytime(detail.playtimeMinutes)} played</span><span aria-hidden>·</span>
              <span>{detail.installed ? "Installed" : "Not installed"}</span><span aria-hidden>·</span>
              <span>{detail.unlockedKeys.length}/{detail.achievementTotal} achievements</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {detail.installed ? (
                <>
                  <Button size="sm" variant="success" onClick={() => act(detail, "play", { minutes: 30 }, "Played 30 minutes (simulated)")}><PlayIcon size={14} /> Play 30m (sim)</Button>
                  <Button size="sm" variant="secondary" onClick={() => act(detail, "uninstall", undefined, "Uninstalled (simulated)")}>Uninstall</Button>
                </>
              ) : (
                <Button size="sm" onClick={() => act(detail, "install", undefined, "Installed (simulated)")}><DownloadIcon size={14} /> Install (sim)</Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => remove(detail)}><XIcon size={14} /> Remove from library</Button>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-text-primary">Achievements <span className="text-text-muted font-normal">(simulated unlocks)</span></h3>
              <AchievementList gameId={detail.gameId} unlocked={detail.unlockedKeys} onUnlock={(k) => unlock(detail, k)} busyId={busyId} />
            </div>
          </div>
        ) : null}
      </Modal>
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}

function AchievementList({ gameId, unlocked, onUnlock, busyId }: { gameId: string; unlocked: string[]; onUnlock: (k: string) => void; busyId: string | null }) {
  const [list, setList] = useState<{ key: string; name: string; description: string; rarityPct: number; unlocked: boolean }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = await apiFetch<{ achievements: { key: string; name: string; description: string; rarityPct: number; unlocked: boolean }[] }>(`/api/library/${gameId}/achievements`);
      if (cancelled) return;
      if (r.ok) setList(r.data.achievements);
      else setErr(r.error.message);
    })();
    return () => { cancelled = true; };
  }, [gameId, unlocked]);
  if (err) return <p className="text-xs text-danger">{err}</p>;
  if (!list.length) return <p className="text-xs text-text-muted">Loading achievements…</p>;
  return (
    <div className="flex flex-col gap-2">
      {list.map((a) => (
        <div key={a.key} className="flex items-center justify-between gap-3 rounded bg-bg-raised px-3 py-2">
          <div className="min-w-0">
            <p className={cn("truncate text-[13px] font-medium", a.unlocked ? "text-discount" : "text-text-primary")}>{a.name}{a.unlocked ? " — unlocked" : ""}</p>
            <p className="truncate text-[11px] text-text-muted">{a.description} · {a.rarityPct}% unlock rate</p>
          </div>
          {!a.unlocked ? <Button size="sm" variant="secondary" loading={busyId === gameId + a.key} onClick={() => onUnlock(a.key)}>Unlock (sim)</Button> : <TrophyIcon size={18} className="text-discount shrink-0" />}
        </div>
      ))}
    </div>
  );
}
