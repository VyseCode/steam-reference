"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import { Button, Input } from "@/components/ui/primitives";
import { LogoMark } from "@/components/icons";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await apiFetch("/api/auth/register", { method: "POST", body: JSON.stringify({ username, email, password }) });
    setBusy(false);
    if (r.ok) router.push("/store");
    else setError(r.error.message);
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-header px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <LogoMark size={44} />
          <h1 className="text-xl font-bold tracking-[0.15em] uppercase text-text-primary">Join Steamforge</h1>
          <p className="text-sm text-text-secondary">Create your simulated account — $50 wallet credit included</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4 rounded-lg bg-bg-panel border border-border-subtle p-6">
          <Input name="username" label="Username" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} maxLength={24} hint="3–24 chars, letters/numbers/underscore" autoComplete="username" />
          <Input name="email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <Input name="password" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} hint="At least 8 characters" autoComplete="new-password" />
          {error ? <p role="alert" className="rounded bg-danger/15 px-3 py-2 text-sm text-danger">{error}</p> : null}
          <Button type="submit" loading={busy} className="w-full">Create Account</Button>
          <p className="text-center text-[13px] text-text-secondary">Already have an account? <Link href="/login" className="text-accent hover:underline">Sign in</Link></p>
        </form>
        <p className="mt-4 text-center text-xs text-text-muted">Independent reference clone inspired by Steam — not affiliated. All data fictional.</p>
      </div>
    </div>
  );
}
