"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import { Button, Input } from "@/components/ui/primitives";
import { LogoMark } from "@/components/icons";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("demo@steamforge.test");
  const [password, setPassword] = useState("Demo1234!");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    setBusy(false);
    if (r.ok) router.push(params.get("next") ?? "/store");
    else setError(r.error.message);
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-header px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <LogoMark size={44} />
          <h1 className="text-xl font-bold tracking-[0.15em] uppercase text-text-primary">Steamforge</h1>
          <p className="text-sm text-text-secondary">Sign in to the simulated store</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4 rounded-lg bg-bg-panel border border-border-subtle p-6">
          <Input name="email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <Input name="password" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          {error ? <p role="alert" className="rounded bg-danger/15 px-3 py-2 text-sm text-danger">{error}</p> : null}
          <Button type="submit" loading={busy} className="w-full">Sign In</Button>
          <p className="text-center text-[13px] text-text-secondary">New here? <Link href="/register" className="text-accent hover:underline">Create an account</Link></p>
          <p className="rounded bg-bg-raised px-3 py-2 text-center text-xs text-text-muted">Demo: demo@steamforge.test / Demo1234!</p>
        </form>
        <p className="mt-4 text-center text-xs text-text-muted">Independent reference clone inspired by Steam — not affiliated. All data fictional.</p>
      </div>
    </div>
  );
}
export default function LoginPage() {
  return <Suspense><LoginInner /></Suspense>;
}
