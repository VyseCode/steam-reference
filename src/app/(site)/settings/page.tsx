"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, fmtPrice } from "@/lib/api-client";
import type { PublicUser } from "@/lib/domain/types";
import { Avatar, Button, ErrorState, Input, Select, Skeleton, Textarea, Toasts, useToasts } from "@/components/ui/primitives";
import { UsersIcon, WalletIcon } from "@/components/icons";

type Family = { outgoing: { id: string; status: string; otherUsername: string; gameTitle: string; gameSlug: string }[]; incoming: { id: string; status: string; otherUsername: string; gameTitle: string; gameSlug: string }[]; slotsUsed: number; slotsMax: number };
type LibItem = { gameId: string; title: string; slug: string };

export default function SettingsPage() {
  const router = useRouter();
  const toasts = useToasts();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [privacy, setPrivacy] = useState("public");
  const [hue, setHue] = useState(205);
  const [family, setFamily] = useState<Family | null>(null);
  const [lib, setLib] = useState<LibItem[]>([]);
  const [borrower, setBorrower] = useState("");
  const [shareGameId, setShareGameId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [me, fam, library] = await Promise.all([
      apiFetch<{ user: PublicUser | null }>("/api/auth/me"),
      apiFetch<Family>("/api/family"),
      apiFetch<LibItem[]>("/api/library"),
    ]);
    if (me.ok && me.data.user) {
      setUser(me.data.user);
      setDisplayName(me.data.user.displayName);
      setBio(me.data.user.bio);
      setPrivacy(me.data.user.privacy);
      setHue(me.data.user.avatarColor);
    } else setError("You must be signed in to view settings.");
    if (fam.ok) setFamily(fam.data);
    if (library.ok) { setLib(library.data); if (library.data[0]) setShareGameId(library.data[0].gameId); }
    setLoading(false);
  }, []);
  useEffect(() => { const t = setTimeout(() => { load(); }, 0); return () => clearTimeout(t); }, [load]);

  async function save() {
    const r = await apiFetch<PublicUser>("/api/auth/me", { method: "PATCH", body: JSON.stringify({ displayName, bio, privacy, avatarColor: hue }) });
    if (r.ok) { setUser(r.data); toasts.ok("Profile saved"); }
    else toasts.err(r.error.message);
  }
  async function topup() {
    const r = await apiFetch<PublicUser>("/api/auth/wallet/topup", { method: "POST", body: JSON.stringify({ amountCents: 5000 }) });
    if (r.ok) { setUser(r.data); toasts.ok("Wallet topped up $50.00 (simulated)"); }
    else toasts.err(r.error.message);
  }
  async function share() {
    if (!borrower.trim() || !shareGameId) { toasts.err("Pick a borrower username and a game"); return; }
    const r = await apiFetch<Family>("/api/family", { method: "POST", body: JSON.stringify({ borrowerUsername: borrower.trim(), gameId: shareGameId }) });
    if (r.ok) { setFamily(r.data); toasts.ok("Game shared (simulated family sharing)"); }
    else toasts.err(r.error.message);
  }
  async function revoke(id: string) {
    const r = await apiFetch<Family>(`/api/family/${id}/revoke`, { method: "POST" });
    if (r.ok) { setFamily(r.data); toasts.ok("Share revoked"); }
    else toasts.err(r.error.message);
  }

  if (loading) return <div className="flex flex-col gap-3"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>;
  if (error || !user) return <ErrorState message={error ?? "Not signed in"} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-text-primary">Account Settings</h1>

      <section aria-label="Profile" className="rounded bg-bg-panel border border-border-subtle p-5 flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Avatar username={user.username} color={hue} size={64} />
          <div>
            <p className="font-semibold text-text-primary">{displayName || user.username}</p>
            <p className="text-sm text-text-muted">@{user.username} · {user.email}</p>
            <Link href={`/profile/${user.username}`} className="text-[13px] text-accent hover:underline">View public profile</Link>
          </div>
        </div>
        <Input name="displayName" label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} />
        <Textarea name="bio" label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={280} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Profile privacy" name="privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
            <option value="public">Public</option><option value="friends">Friends</option><option value="private">Private</option>
          </Select>
          <div>
            <label htmlFor="hue" className="text-[13px] font-medium text-text-secondary">Avatar color ({hue}°)</label>
            <input id="hue" type="range" min={0} max={359} value={hue} onChange={(e) => setHue(Number(e.target.value))} className="mt-2.5 w-full accent-accent-strong" />
          </div>
        </div>
        <div><Button onClick={save}>Save Profile</Button></div>
      </section>

      <section aria-label="Wallet" className="rounded bg-bg-panel border border-border-subtle p-5 flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary"><WalletIcon size={18} className="text-accent" /> Simulated Wallet</h2>
        <p className="text-sm text-text-secondary">Balance: <span className="font-bold text-text-primary">{fmtPrice(user.walletCents)}</span> — simulated funds for checkout testing.</p>
        <div><Button variant="secondary" size="sm" onClick={topup}>Top up $50 (simulated)</Button></div>
      </section>

      <section aria-label="Family sharing" className="rounded bg-bg-panel border border-border-subtle p-5 flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary"><UsersIcon size={18} className="text-accent" /> Family Sharing <span className="text-xs font-normal text-text-muted">(simulated, {family?.slotsUsed ?? 0}/{family?.slotsMax ?? 5} slots used)</span></h2>
        <p className="text-sm text-text-secondary">Share one of your games with another Steamforge user. They get a shared library copy until you revoke it.</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Input name="borrower" label="Borrower username" value={borrower} onChange={(e) => setBorrower(e.target.value)} placeholder="e.g. novafox" />
          <Select label="Your game" name="share-game" value={shareGameId} onChange={(e) => setShareGameId(e.target.value)}>
            {!lib.length ? <option value="">No owned games</option> : lib.map((g) => <option key={g.gameId} value={g.gameId}>{g.title}</option>)}
          </Select>
          <Button onClick={share}>Share</Button>
        </div>
        {family && family.outgoing.length ? (
          <div className="flex flex-col gap-2">
            <h3 className="text-[13px] font-semibold text-text-secondary">You are sharing</h3>
            {family.outgoing.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded bg-bg-raised px-3 py-2 text-sm">
                <span className="flex-1 text-text-primary">{s.gameTitle} → <span className="text-accent">{s.otherUsername}</span> <span className="text-text-muted">({s.status})</span></span>
                {s.status === "active" ? <Button size="sm" variant="secondary" onClick={() => revoke(s.id)}>Revoke</Button> : null}
              </div>
            ))}
          </div>
        ) : null}
        {family && family.incoming.length ? (
          <div className="flex flex-col gap-2">
            <h3 className="text-[13px] font-semibold text-text-secondary">Shared with you</h3>
            {family.incoming.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded bg-bg-raised px-3 py-2 text-sm">
                <span className="flex-1 text-text-primary">{s.gameTitle} <span className="text-text-muted">from</span> <span className="text-accent">{s.otherUsername}</span> <span className="text-text-muted">({s.status})</span></span>
                <Link href="/library" className="text-accent hover:underline text-[13px]">Open library</Link>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => router.push("/backlog")}>Open Backlog Planner</Button>
        <Button variant="secondary" onClick={() => router.push("/bundles")}>Open Bundle Builder</Button>
      </div>
      <Toasts toasts={toasts.toasts} />
    </div>
  );
}
