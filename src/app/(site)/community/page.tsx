"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api-client";
import { GameArt, timeAgo } from "@/components/GameArt";
import { Avatar, Button, EmptyState, ErrorState, Skeleton, Tabs, Textarea, Toasts, useToasts } from "@/components/ui/primitives";
import { MessageIcon } from "@/components/icons";

type FeedItem = { id: string; username: string; type: string; text: string; gameId: string | null; gameTitle: string; createdAt: string | null };
type Discussion = { id: string; username: string; title: string; body: string; gameTitle: string; createdAt: string | null };

export default function CommunityPage() {
  const toasts = useToasts();
  const [tab, setTab] = useState("feed");
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [authed, setAuthed] = useState(false);

  const loadFeed = useCallback(async (cur?: string) => {
    const qs = cur ? `?cursor=${encodeURIComponent(cur)}&limit=20` : "?limit=20";
    const r = await apiFetch<FeedItem[]>(`/api/community/feed${qs}`);
    if (r.ok) {
      setFeed((f) => cur ? [...f, ...r.data] : r.data);
      setCursor((r.meta?.nextCursor as string | null) ?? null);
    } else setError(r.error.message);
  }, []);
  const loadDisc = useCallback(async () => {
    const r = await apiFetch<Discussion[]>("/api/community/discussions?limit=20");
    if (r.ok) setDiscussions(r.data);
  }, []);
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      (async () => {
        if (!cancelled) setLoading(true);
        await Promise.all([loadFeed(), loadDisc()]);
        const me = await apiFetch<{ user: unknown }>("/api/auth/me");
        if (cancelled) return;
        if (me.ok) setAuthed(!!me.data.user);
        setLoading(false);
      })();
    }, 0);
    return () => { cancelled = true; clearTimeout(t); };
  }, [loadFeed, loadDisc]);

  async function post() {
    if (!title.trim() || !body.trim()) { toasts.err("Title and body are required"); return; }
    const r = await apiFetch("/api/community/discussions", { method: "POST", body: JSON.stringify({ title: title.trim(), body: body.trim() }) });
    if (r.ok) { toasts.ok("Discussion posted"); setTitle(""); setBody(""); loadDisc(); loadFeed(); }
    else toasts.err(r.error.message);
  }

  if (loading) return <div className="flex flex-col gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>;
  if (error) return <ErrorState message={error} onRetry={() => loadFeed()} />;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-text-primary">Community Hub</h1>
      <Tabs tabs={[{ id: "feed", label: "Activity Feed" }, { id: "discussions", label: "Discussions" }]} active={tab} onChange={setTab} />
      {tab === "feed" ? (
        <div className="flex flex-col gap-2">
          {!feed.length ? <EmptyState title="No activity yet" body="Purchases, reviews and unlocks from the community will appear here." /> : feed.map((f) => (
            <article key={f.id} className="flex gap-3 rounded bg-bg-panel border border-border-subtle p-3.5">
              <Avatar username={f.username} color={180} size={38} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-text-secondary">
                  <Link href={`/profile/${f.username}`} className="font-semibold text-accent hover:underline">{f.username}</Link>{" "}
                  <span className="text-text-primary">{f.text}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-text-muted">{f.type} · {timeAgo(f.createdAt)}</p>
              </div>
              {f.gameTitle ? <GameArt title={f.gameTitle} hue1={210} hue2={260} className="hidden sm:block h-11 w-24 shrink-0 rounded" small /> : null}
            </article>
          ))}
          {cursor ? <div className="flex justify-center pt-2"><Button variant="secondary" onClick={() => loadFeed(cursor)}>Load more</Button></div> : null}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {authed ? (
            <div className="rounded bg-bg-panel border border-border-subtle p-4 flex flex-col gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary"><MessageIcon size={16} className="text-accent" /> Start a discussion</h2>
              <input aria-label="Discussion title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="h-9 rounded bg-bg-input px-3 text-sm text-white placeholder:text-text-muted outline-none focus:ring-2 focus:ring-accent" />
              <Textarea name="comm-body" value={body} onChange={(e) => setBody(e.target.value)} placeholder="What's on your mind?" rows={3} />
              <div><Button size="sm" onClick={post}>Post Discussion</Button></div>
            </div>
          ) : <p className="text-sm text-text-secondary"><Link href="/login" className="text-accent hover:underline">Sign in</Link> to post a discussion.</p>}
          {!discussions.length ? <EmptyState title="No discussions yet" body="Be the first to start a conversation." /> : discussions.map((d) => (
            <article key={d.id} className="rounded bg-bg-panel border border-border-subtle p-4">
              <h3 className="text-sm font-semibold text-text-primary">{d.title}</h3>
              <p className="mt-0.5 text-[11px] text-text-muted">by <Link href={`/profile/${d.username}`} className="text-accent hover:underline">{d.username}</Link> · {timeAgo(d.createdAt)}{d.gameTitle ? ` · ${d.gameTitle}` : ""}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-text-secondary">{d.body}</p>
            </article>
          ))}
        </div>
      )}
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}
