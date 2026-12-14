import { connectDB } from "../db";
import { Game, LibraryItem, WishlistItem, type GameDoc, type WishlistDoc } from "../../models";
import type { SessionUser } from "../auth";
import { conflict, notFound } from "../errors";
import { effectivePrice, type WishlistView } from "./types";
import { publish } from "../events";

export async function listWishlist(session: SessionUser): Promise<WishlistView[]> {
  await connectDB();
  const items = await WishlistItem.find({ userId: session.id }).sort({ createdAt: -1 }).limit(200).lean() as unknown as WishlistDoc[];
  if (!items.length) return [];
  const games = await Game.find({ _id: { $in: items.map((i) => i.gameId) } }).select("slug title genre hue1 hue2 priceCents discountPct").lean() as unknown as GameDoc[];
  const byId = new Map(games.map((g) => [String(g._id), g]));
  return items.map((i) => {
    const g = byId.get(String(i.gameId));
    const eff = g ? effectivePrice(g.priceCents, g.discountPct) : i.priceAtAddCents;
    return {
      id: String(i._id), gameId: String(i.gameId), slug: g?.slug ?? "", title: g?.title ?? "Unknown",
      genre: g?.genre ?? "", hue1: g?.hue1 ?? 210, hue2: g?.hue2 ?? 260,
      priceCents: g?.priceCents ?? i.priceAtAddCents, discountPct: g?.discountPct ?? 0,
      effectiveCents: eff, priceAtAddCents: i.priceAtAddCents, priceDropped: eff < i.priceAtAddCents,
    };
  }).filter((v) => v.slug);
}
export async function addToWishlist(session: SessionUser, gameId: string) {
  await connectDB();
  const game = await Game.findById(gameId).select("priceCents discountPct").lean() as { priceCents: number; discountPct: number } | null;
  if (!game) throw notFound("Game not found");
  const owned = await LibraryItem.findOne({ userId: session.id, gameId, hidden: { $ne: true } }).select("_id").lean();
  if (owned) throw conflict("You already own this game");
  const existing = await WishlistItem.findOne({ userId: session.id, gameId }).lean();
  if (existing) throw conflict("Already in wishlist");
  const item = await WishlistItem.create({ userId: session.id, gameId, priceAtAddCents: effectivePrice(game.priceCents, game.discountPct) });
  publish({ type: "wishlist.added", entity: "wishlistItem", entityId: String(item._id), actorId: session.id });
  return listWishlist(session);
}
export async function removeFromWishlist(session: SessionUser, gameId: string) {
  await connectDB();
  const res = await WishlistItem.deleteOne({ userId: session.id, gameId });
  if (!res.deletedCount) throw notFound("Wishlist item not found");
  return listWishlist(session);
}
