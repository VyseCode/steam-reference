"use client";
import Link from "next/link";
import type { GameSummary } from "@/lib/domain/types";
import { GameArt, PriceBlock } from "./GameArt";
import { Badge } from "./ui/primitives";
export function GameCard({ game }: { game: GameSummary }) {
  return (
    <Link href={`/games/${game.slug}`} className="group block overflow-hidden rounded bg-bg-panel border border-border-subtle transition-all duration-150 hover:border-accent/50 hover:-translate-y-0.5">
      <GameArt title={game.title} hue1={game.hue1} hue2={game.hue2} className="aspect-[16/8]" small />
      <div className="p-3">
        <h3 className="truncate text-sm font-semibold text-text-primary group-hover:text-accent">{game.title}</h3>
        <p className="mt-0.5 truncate text-xs text-text-muted">{game.genre} · {game.developer}</p>
        <div className="mt-2 flex items-end justify-between gap-2">
          <PriceBlock priceCents={game.priceCents} discountPct={game.discountPct} effectiveCents={game.effectiveCents} />
          {game.reviewCount > 0 ? <Badge>{game.ratingPct}% positive</Badge> : null}
        </div>
      </div>
    </Link>
  );
}
export function GameRow({ game }: { game: GameSummary }) {
  return (
    <Link href={`/games/${game.slug}`} className="group flex items-center gap-3 rounded bg-bg-panel border border-border-subtle px-3 py-2 transition-colors hover:bg-bg-raised">
      <GameArt title={game.title} hue1={game.hue1} hue2={game.hue2} className="h-12 w-28 shrink-0 rounded" small />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-semibold text-text-primary group-hover:text-accent">{game.title}</h3>
        <p className="truncate text-xs text-text-muted">{game.genre} · {game.tags.slice(0, 3).join(", ")}</p>
      </div>
      <span className="hidden sm:block text-xs text-text-secondary">{game.ratingPct}%</span>
      <PriceBlock priceCents={game.priceCents} discountPct={game.discountPct} effectiveCents={game.effectiveCents} />
    </Link>
  );
}
