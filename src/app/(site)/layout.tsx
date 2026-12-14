"use client";
import { useRouter } from "next/navigation";
import { TopNav, StoreSubNav, useMe } from "@/components/TopNav";
import { apiFetch } from "@/lib/api-client";
import { LogoMark } from "@/components/icons";
import Link from "next/link";
import { Suspense } from "react";
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const { user, setUser } = useMe();
  const router = useRouter();
  async function logout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/store");
    router.refresh();
  }
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={null}><TopNav user={user} onLogout={logout} /></Suspense>
      <Suspense fallback={null}><StoreSubNav /></Suspense>
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-border-subtle bg-bg-header">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-6 text-[13px] text-text-secondary sm:flex-row sm:items-center">
          <span className="flex items-center gap-2 text-text-primary"><LogoMark size={20} /> Steamforge</span>
          <nav className="flex flex-wrap gap-4" aria-label="Footer">
            <Link href="/store" className="hover:text-text-primary">Store</Link>
            <Link href="/library" className="hover:text-text-primary">Library</Link>
            <Link href="/community" className="hover:text-text-primary">Community</Link>
            <Link href="/backlog" className="hover:text-text-primary">Backlog</Link>
            <Link href="/bundles" className="hover:text-text-primary">Bundles</Link>
            <Link href="/settings" className="hover:text-text-primary">Settings</Link>
          </nav>
          <p className="sm:ml-auto text-text-muted">Independent reference clone inspired by Steam — not affiliated. All data fictional; purchases simulated.</p>
        </div>
      </footer>
    </div>
  );
}
