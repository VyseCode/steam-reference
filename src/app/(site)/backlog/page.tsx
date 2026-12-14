"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { BacklogView } from "@/lib/domain/backlog";
import type { GameSummary } from "@/lib/domain/types";
import { GameArt, fmtPlaytime } from "@/components/GameArt";
import { Badge, Button, EmptyState, ErrorState, Input, Select, Skeleton, Toasts, useToasts } from "@/components/ui/primitives";
import { ListIcon, TrashIcon } from "@/components/icons";
import { cn } from "@/components/ui/cn";

const STATUSES = ["want", "playing", "paused", "done"] as const;
const STATUS_LABEL: Record<string, string> = { want: "Want to Play", playing: "Playing", paused: "Paused", done: "Completed" };

function BacklogInner() {
  const router = useRouter();
  const params = useSearchParams();
  const toasts = useToasts();
  const [items, setItems] = useState<BacklogView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [catalog, setCatalog] = useState<GameSummary[]>([]);
  const [pickGame, setPickGame] = useState("");
  const [pickStatus, setPickStatus] = useState("want");
  const [pickGoal, setPickGoal] = useState("600");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    const me = await apiFetch<{ user: unknown }>("/api/auth/me");
    if (me.ok && !me.data.user) { setAuthed(false); setLoading(false); return; }
    setAuthed(true);
    const [b, g] = await Promise.all([
      apiFetch<BacklogView[]>("/api/backlog"),
      apiFetch<GameSummary[]>("/api/games?limit=100&sort=title"),
    ]);
    if (b.ok) setItems(b.data);
    else setError(b.error.message);
    if (g.ok) { setCatalog(g.data); if (g.data[0] && !pickGame) setPickGame(g.data[0].id); }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  useEffect(() => {
    const gid = params.get("game");
    if (gid && catalog.length) { const t = setTimeout(() => setPickGame(gid), 0); return () => clearTimeout(t); }
  }, [params, catalog]);

  async function add() {
    if (!pickGame) { toasts.err("Pick a game first"); return; }
    const r = await apiFetch<BacklogView[]>("/api/backlog", { method: "POST", body: JSON.stringify({ gameId: pickGame, status: pickStatus, goalMinutes: Number(pickGoal) || 0, note: "" }) });
    if (r.ok) { setItems(r.data); toasts.ok("Added to backlog"); }
    else toasts.err(r.error.message);
  }
  async function patch(item: BacklogView, patch: Record<string, unknown>) {
    const r = await apiFetch<BacklogView[]>(`/api/backlog/${item.id}`, { method: "PATCH", body: JSON.stringify(patch) });
    if (r.ok) setItems(r.data);
    else toasts.err(r.error.message);
  }
  async function remove(item: BacklogView) {
    const r = await apiFetch<BacklogView[]>(`/api/backlog/${item.id}`, { method: "DELETE" });
    if (r.ok) { setItems(r.data); toasts.ok("Removed from backlog"); }
    else toasts.err(r.error.message);
  }

  if (authed === false) return <EmptyState title="Sign in to plan your backlog" body="Set playtime goals and track games from want-to-play to completed." action={<Button onClick={() => router.push("/login")}>Sign In</Button>} />;
  if (loading) return <div className="flex flex-col gap-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const shown = filter === "all" ? items : items.filter((i) => i.status === filter);
  const totalGoal = items.reduce((s, i) => s + i.goalMinutes, 0);
  const totalPlayed = items.reduce((s, i) => s + i.playtimeMinutes, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary"><ListIcon size={24} className="text-accent" /> Backlog Planner</h1>
        <Badge tone="accent">Creative</Badge>
        <span className="text-sm text-text-muted">{items.length} tracked · {fmtPlaytime(totalPlayed)} played of {fmtPlaytime(totalGoal)} goal</span>
      </div>
      <p className="max-w-2xl text-sm text-text-secondary">A playtime-goal pipeline for your library: move games from <em>Want</em> to <em>Done</em>, set minute goals, and watch progress fill from your simulated play sessions.</p>

      <div className="rounded bg-bg-panel border border-border-subtle p-4">
        <h2 className="mb-3 text-sm font-semibold text-text-primary">Add a game</h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_160px_140px_auto] sm:items-end">
          <Select label="Game" name="backlog-game" value={pickGame} onChange={(e) => setPickGame(e.target.value)}>
            {catalog.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </Select>
          <Select label="Status" name="backlog-status" value={pickStatus} onChange={(e) => setPickStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Input name="backlog-goal" label="Goal (minutes)" type="number" min={0} value={pickGoal} onChange={(e) => setPickGoal(e.target.value)} />
          <Button onClick={add}>Add to Backlog</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by status">
        <button role="tab" aria-selected={filter === "all"} onClick={() => setFilter("all")} className={cn("rounded-full px-3 py-1 text-xs font-medium cursor-pointer border", filter === "all" ? "bg-accent-strong text-white border-transparent" : "bg-bg-panel text-text-secondary border-border-subtle hover:bg-bg-hover")}>All ({items.length})</button>
        {STATUSES.map((s) => (
          <button key={s} role="tab" aria-selected={filter === s} onClick={() => setFilter(s)} className={cn("rounded-full px-3 py-1 text-xs font-medium cursor-pointer border", filter === s ? "bg-accent-strong text-white border-transparent" : "bg-bg-panel text-text-secondary border-border-subtle hover:bg-bg-hover")}>{STATUS_LABEL[s]} ({items.filter((i) => i.status === s).length})</button>
        ))}
      </div>

      {!shown.length ? <EmptyState title="Nothing here yet" body="Add a game above or browse the store to start your backlog." action={<Button variant="secondary" size="sm" onClick={() => router.push("/store")}>Browse Store</Button>} /> : (
        <div className="flex flex-col gap-2">
          {shown.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 rounded bg-bg-panel border border-border-subtle p-3">
              <Link href={`/games/${item.slug}`} className="shrink-0"><GameArt title={item.title} hue1={item.hue1} hue2={item.hue2} className="h-14 w-32 rounded" small /></Link>
              <div className="min-w-[180px] flex-1">
                <Link href={`/games/${item.slug}`} className="text-sm font-semibold text-text-primary hover:text-accent">{item.title}</Link>
                <p className="text-xs text-text-muted">{item.genre} · {item.owned ? "Owned" : "Not owned"} · {fmtPlaytime(item.playtimeMinutes)} played</p>
                {item.goalMinutes > 0 ? (
                  <div className="mt-1.5 max-w-xs">
                    <div className="flex justify-between text-[11px] text-text-secondary"><span>Goal {fmtPlaytime(item.goalMinutes)}</span><span>{item.progressPct}%</span></div>
                    <div className="mt-0.5 h-1.5 rounded bg-bg-hover overflow-hidden" role="progressbar" aria-valuenow={item.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label={`${item.title} goal progress`}><div className="h-full bg-discount transition-all" style={{ width: `${item.progressPct}%` }} /></div>
                  </div>
                ) : null}
              </div>
              <div className="w-40">
                <Select name={`status-${item.id}`} value={item.status} onChange={(e) => patch(item, { status: e.target.value })} aria-label={`Status for ${item.title}`}>
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </Select>
              </div>
              <div className="w-28">
                <Input name={`goal-${item.id}`} label="" type="number" min={0} defaultValue={item.goalMinutes} aria-label={`Goal minutes for ${item.title}`} onBlur={(e) => { const v = Number(e.target.value); if (v !== item.goalMinutes) patch(item, { goalMinutes: v }); }} />
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove(item)} aria-label={`Remove ${item.title} from backlog`}><TrashIcon size={15} /></Button>
            </div>
          ))}
        </div>
      )}
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}
export default function BacklogPage() {
  return <Suspense fallback={<Skeleton className="h-40" />}><BacklogInner /></Suspense>;
}
