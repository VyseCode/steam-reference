"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, fmtPrice } from "@/lib/api-client";
import type { PublicUser } from "@/lib/domain/types";
import { Avatar } from "./ui/primitives";
import { CartIcon, ChevronDownIcon, LogoMark, SearchIcon, WalletIcon } from "./icons";
import { cn } from "./ui/cn";

export function useMe() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    apiFetch<{ user: PublicUser | null }>("/api/auth/me").then((r) => {
      if (cancelled) return;
      if (r.ok) setUser(r.data.user);
      setReady(true);
    });
    return () => { cancelled = true; };
  }, []);
  return { user, setUser, ready };
}
export function TopNav({ user, onLogout }: { user: PublicUser | null; onLogout: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (!user) { const t = setTimeout(() => setCartCount(0), 0); return () => clearTimeout(t); }
    let cancelled = false;
    apiFetch<{ items: unknown[] }>("/api/cart").then((r) => { if (!cancelled && r.ok) setCartCount(r.data.items.length); });
    return () => { cancelled = true; };
  }, [user, pathname]);
  const nav = [
    { href: "/store", label: "STORE", match: pathname.startsWith("/store") || pathname.startsWith("/games") || pathname === "/" },
    { href: "/library", label: "LIBRARY", match: pathname.startsWith("/library") },
    { href: "/community", label: "COMMUNITY", match: pathname.startsWith("/community") },
  ];
  return (
    <header className="sticky top-0 z-40 bg-bg-header shadow-md">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 text-text-primary shrink-0" aria-label="Steamforge home">
          <LogoMark size={30} />
          <span className="text-lg font-bold tracking-[0.18em] uppercase hidden sm:inline">Steamforge</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 overflow-x-auto">
          {nav.map((n) => (
            <Link key={n.label} href={n.href} aria-current={n.match ? "page" : undefined} className={cn("px-3 py-2 text-[15px] font-semibold tracking-wider transition-colors whitespace-nowrap", n.match ? "text-accent" : "text-text-secondary hover:text-text-primary")}>{n.label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <form className="relative hidden md:block" onSubmit={(e) => { e.preventDefault(); router.push(`/store?q=${encodeURIComponent(query)}`); }}>
            <label htmlFor="top-search" className="sr-only">Search the store</label>
            <SearchIcon size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input id="top-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="search" className="h-8 w-44 lg:w-56 rounded bg-bg-input pl-8 pr-3 text-sm text-white placeholder:text-text-muted outline-none focus:ring-2 focus:ring-accent" />
          </form>
          {user ? (
            <>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded bg-bg-panel px-2.5 py-1 text-[13px] text-text-secondary" title="Simulated wallet balance">
                <WalletIcon size={15} /> {fmtPrice(user.walletCents)}
              </span>
              <Link href="/cart" aria-label={`Cart, ${cartCount} items`} className="relative inline-flex h-9 w-9 items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-bg-hover">
                <CartIcon size={20} />
                {cartCount > 0 ? <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-strong px-1 text-[10px] font-bold text-white">{cartCount}</span> : null}
              </Link>
              <div className="relative">
                <button onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen} className="flex items-center gap-1.5 rounded px-1.5 py-1 hover:bg-bg-hover cursor-pointer">
                  <Avatar username={user.username} color={user.avatarColor} size={30} />
                  <span className="hidden lg:inline text-sm font-medium text-accent max-w-[120px] truncate">{user.displayName}</span>
                  <ChevronDownIcon size={14} className="text-text-secondary" />
                </button>
                {menuOpen ? (
                  <div role="menu" className="absolute right-0 top-full mt-1 w-52 rounded bg-bg-raised border border-border-subtle shadow-xl py-1.5 z-50">
                    {[
                      { href: `/profile/${user.username}`, label: "View Profile" },
                      { href: "/wishlist", label: "Wishlist" },
                      { href: "/backlog", label: "Backlog Planner" },
                      { href: "/bundles", label: "Bundle Builder" },
                      { href: "/settings", label: "Account Settings" },
                    ].map((l) => (
                      <Link key={l.href} href={l.href} role="menuitem" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-text-primary hover:bg-bg-hover">{l.label}</Link>
                    ))}
                    <button role="menuitem" onClick={() => { setMenuOpen(false); onLogout(); }} className="block w-full text-left px-4 py-2 text-sm text-text-primary hover:bg-bg-hover cursor-pointer">Sign out</button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="rounded bg-accent-strong px-3.5 py-1.5 text-sm font-medium text-white hover:brightness-110">Sign in</Link>
              <Link href="/register" className="hidden sm:inline rounded bg-bg-hover px-3.5 py-1.5 text-sm font-medium text-text-primary hover:bg-bg-active">Join Steamforge</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
export function StoreSubNav() {
  const pathname = usePathname();
  const links = [
    { href: "/store", label: "Your Store" },
    { href: "/store?sort=discount", label: "Specials" },
    { href: "/store?sort=release", label: "New Releases" },
    { href: "/backlog", label: "Backlog Planner" },
    { href: "/bundles", label: "Bundle Builder" },
  ];
  return (
    <div className="bg-gradient-to-r from-bg-hover via-bg-panel to-bg-app">
      <div className="mx-auto flex max-w-[1200px] items-center gap-1 overflow-x-auto px-4 py-1.5">
        {links.map((l) => (
          <Link key={l.label} href={l.href} className={cn("whitespace-nowrap rounded px-3 py-1 text-[13px] text-text-primary hover:bg-white/10", pathname === l.href.split("?")[0] && l.label === "Your Store" ? "bg-white/10" : "")}>{l.label}</Link>
        ))}
        <span className="ml-auto hidden md:inline text-[11px] uppercase tracking-wider text-text-secondary">Simulated store — test cards only</span>
      </div>
    </div>
  );
}
