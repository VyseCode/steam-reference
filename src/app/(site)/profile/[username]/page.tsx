"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { PublicUser } from "@/lib/domain/types";
import { GameArt, fmtPlaytime, timeAgo } from "@/components/GameArt";
import { Avatar, Badge, EmptyState, ErrorState, Skeleton } from "@/components/ui/primitives";
import { GamepadIcon, TrophyIcon } from "@/components/icons";

type Profile = {
  user: PublicUser; limited: boolean;
  stats: { gamesOwned: number; totalPlaytimeMinutes: number; achievementsUnlocked: number; achievementsPossible: number; completionPct: number } | null;
  showcase: { gameTitle: string; slug: string; name: string; key: string; rarityPct: number; hue1: number; hue2: number }[];
  recent: { id: string; type: string; text: string; gameTitle: string; createdAt: string | null }[];
  games: { slug: string; title: string; hue1: number; hue2: number; playtimeMinutes: number }[];
};

function ProfileInner() {
  const params = useParams<{ username: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const r = await apiFetch<Profile>(`/api/users/${params.username}`);
    if (r.ok) setProfile(r.data);
    else setError(r.error.message);
    setLoading(false);
  }, [params.username]);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  if (loading) return <div className="flex flex-col gap-4"><Skeleton className="h-40" /><Skeleton className="h-32" /></div>;
  if (error || !profile) return <ErrorState message={error ?? "Profile not found"} onRetry={load} />;
  const u = profile.user;

  return (
    <div className="sf-fade flex flex-col gap-5">
      <section className="overflow-hidden rounded-lg border border-border-subtle">
        <div className="h-28" style={{ background: `linear-gradient(120deg, hsl(${u.avatarColor} 65% 35%), hsl(${(u.avatarColor + 60) % 360} 65% 20%))` }} aria-hidden />
        <div className="bg-bg-panel px-5 pb-5">
          <div className="-mt-10 flex flex-wrap items-end gap-4">
            <Avatar username={u.username} color={u.avatarColor} size={84} className="ring-4 ring-bg-panel" />
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="text-2xl font-bold text-text-primary">{u.displayName}</h1>
              <p className="text-sm text-text-muted">@{u.username} · member since {u.createdAt ? new Date(u.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short" }) : "—"}</p>
              {u.bio ? <p className="mt-1.5 max-w-xl text-sm text-text-secondary">{u.bio}</p> : null}
            </div>
            <Badge>{u.privacy} profile</Badge>
          </div>
        </div>
      </section>

      {profile.limited ? (
        <EmptyState title="This profile is private" body="This player has hidden their library and stats. Games they own are not shown." />
      ) : (
        <>
          {profile.stats ? (
            <section aria-label="Profile stats" className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: "Games Owned", value: String(profile.stats.gamesOwned), icon: <GamepadIcon size={18} /> },
                { label: "Hours Played", value: fmtPlaytime(profile.stats.totalPlaytimeMinutes), icon: <GamepadIcon size={18} /> },
                { label: "Achievements", value: `${profile.stats.achievementsUnlocked}/${profile.stats.achievementsPossible}`, icon: <TrophyIcon size={18} /> },
                { label: "Completion", value: `${profile.stats.completionPct}%`, icon: <TrophyIcon size={18} /> },
              ].map((s) => (
                <div key={s.label} className="rounded bg-bg-panel border border-border-subtle p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-text-muted">{s.icon} {s.label}</p>
                  <p className="mt-1 text-2xl font-bold text-text-primary">{s.value}</p>
                </div>
              ))}
            </section>
          ) : null}

          <section aria-label="Achievement showcase">
            <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-text-primary"><TrophyIcon size={18} className="text-accent" /> Rarest Achievements</h2>
            {!profile.showcase.length ? <EmptyState title="No achievements unlocked yet" body="Unlocked achievements will be showcased here, rarest first." /> : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {profile.showcase.map((s) => (
                  <Link key={s.key + s.slug} href={`/games/${s.slug}`} className="flex items-center gap-3 rounded bg-bg-panel border border-border-subtle p-3 hover:border-accent/50 transition-colors">
                    <GameArt title={s.gameTitle} hue1={s.hue1} hue2={s.hue2} className="h-12 w-20 shrink-0 rounded" small />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text-primary">{s.name}</p>
                      <p className="truncate text-xs text-text-muted">{s.gameTitle} · {s.rarityPct}% unlock rate</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <section aria-label="Recent activity">
              <h2 className="mb-2 text-base font-semibold text-text-primary">Recent Activity</h2>
              {!profile.recent.length ? <EmptyState title="No recent activity" /> : (
                <div className="flex flex-col gap-2">
                  {profile.recent.map((a) => (
                    <div key={a.id} className="rounded bg-bg-panel border border-border-subtle px-3.5 py-2.5">
                      <p className="text-sm text-text-primary">{a.text}</p>
                      <p className="text-[11px] text-text-muted">{a.type} · {timeAgo(a.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section aria-label="Owned games">
              <h2 className="mb-2 text-base font-semibold text-text-primary">Recently Played</h2>
              {!profile.games.length ? <EmptyState title="No games yet" body="This player's library is empty." /> : (
                <div className="grid grid-cols-2 gap-2">
                  {profile.games.map((g) => (
                    <Link key={g.slug} href={`/games/${g.slug}`} className="overflow-hidden rounded border border-border-subtle hover:border-accent/50 transition-colors">
                      <GameArt title={g.title} hue1={g.hue1} hue2={g.hue2} className="aspect-[16/8]" small />
                      <p className="bg-bg-panel px-2.5 py-1.5 text-xs text-text-secondary">{fmtPlaytime(g.playtimeMinutes)} played</p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return <Suspense fallback={<Skeleton className="h-40" />}><ProfileInner /></Suspense>;
}
