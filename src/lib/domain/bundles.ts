import { connectDB } from "../db";
import { Bundle, CartItem, Game, LibraryItem, Order, User, type GameDoc } from "../../models";
import type { SessionUser } from "../auth";
import { badRequest, conflict, notFound } from "../errors";
import { bundleDiscountPct, effectivePrice } from "./types";
import { publish } from "../events";
import { recordActivity } from "./activity";
import { isTestCard } from "./validation";

export async function quoteBundle(session: SessionUser, gameIds: string[]) {
  await connectDB();
  const unique = [...new Set(gameIds)];
  const games = await Game.find({ _id: { $in: unique } }).select("slug title priceCents discountPct hue1 hue2").lean() as unknown as GameDoc[];
  if (games.length !== unique.length) throw notFound("One or more games not found");
  const owned = await LibraryItem.find({ userId: session.id, gameId: { $in: unique }, hidden: { $ne: true } }).select("gameId").lean() as unknown as { gameId: unknown }[];
  const ownedSet = new Set(owned.map((o) => String(o.gameId)));
  const items = games.map((g) => ({
    gameId: String(g._id), slug: g.slug, title: g.title, hue1: g.hue1, hue2: g.hue2,
    priceCents: g.priceCents, discountPct: g.discountPct, effectiveCents: effectivePrice(g.priceCents, g.discountPct),
    owned: ownedSet.has(String(g._id)),
  }));
  const buyable = items.filter((i) => !i.owned);
  const subtotal = buyable.reduce((s, i) => s + i.effectiveCents, 0);
  const pct = bundleDiscountPct(buyable.length);
  const discount = Math.round(subtotal * pct / 100);
  return { items, buyableCount: buyable.length, subtotalCents: subtotal, discountPct: pct, discountCents: discount, totalCents: subtotal - discount };
}
export async function createBundle(session: SessionUser, name: string, gameIds: string[]) {
  const quote = await quoteBundle(session, gameIds);
  if (!quote.buyableCount) throw badRequest("Bundle contains no purchasable games (all owned)");
  const bundle = await Bundle.create({
    userId: session.id, name, gameIds: quote.items.filter((i) => !i.owned).map((i) => i.gameId),
    subtotalCents: quote.subtotalCents, discountPct: quote.discountPct, totalCents: quote.totalCents,
  });
  publish({ type: "bundle.created", entity: "bundle", entityId: String(bundle._id), actorId: session.id });
  return { id: String(bundle._id), name, ...quote };
}
export async function listBundles(session: SessionUser) {
  await connectDB();
  const docs = await Bundle.find({ userId: session.id }).sort({ createdAt: -1 }).limit(50).lean();
  return (docs as unknown as { _id: unknown; name: string; gameIds: unknown[]; subtotalCents: number; discountPct: number; totalCents: number; createdAt: Date }[]).map((b) => ({
    id: String(b._id), name: b.name, gameCount: b.gameIds.length, subtotalCents: b.subtotalCents, discountPct: b.discountPct, totalCents: b.totalCents, createdAt: b.createdAt?.toISOString?.() ?? null,
  }));
}
export async function checkoutBundle(session: SessionUser, bundleId: string, input: { method: "wallet" | "card"; cardNumber?: string }) {
  await connectDB();
  const bundle = await Bundle.findOne({ _id: bundleId, userId: session.id }).lean() as unknown as { _id: unknown; name: string; gameIds: string[]; subtotalCents: number; discountPct: number; totalCents: number } | null;
  if (!bundle) throw notFound("Bundle not found");
  if (input.method === "card" && !isTestCard(input.cardNumber)) throw badRequest("Use the simulated test card 4242 4242 4242 4242");
  const owned = await LibraryItem.find({ userId: session.id, gameId: { $in: bundle.gameIds }, hidden: { $ne: true } }).select("gameId").lean() as unknown as { gameId: unknown }[];
  if (owned.length) throw conflict("You already own part of this bundle");
  const user = await User.findById(session.id).select("walletCents").lean() as { walletCents: number } | null;
  if (!user) throw notFound("User not found");
  if (input.method === "wallet" && user.walletCents < bundle.totalCents) throw badRequest("Insufficient wallet balance (simulated)");
  const games = await Game.find({ _id: { $in: bundle.gameIds } }).select("title").lean() as unknown as GameDoc[];
  const order = await Order.create({
    userId: session.id,
    items: games.map((g) => ({ gameId: String(g._id), title: g.title, priceCents: 0 })),
    subtotalCents: bundle.subtotalCents, discountCents: bundle.subtotalCents - bundle.totalCents,
    totalCents: bundle.totalCents, paymentMethod: input.method,
  });
  if (input.method === "wallet" && bundle.totalCents > 0) await User.findByIdAndUpdate(session.id, { $inc: { walletCents: -bundle.totalCents } });
  for (const gid of bundle.gameIds) {
    await LibraryItem.findOneAndUpdate({ userId: session.id, gameId: gid }, { $setOnInsert: { userId: session.id, gameId: gid, source: "purchase" }, $set: { hidden: false } }, { upsert: true });
    await CartItem.deleteOne({ userId: session.id, gameId: gid });
  }
  await recordActivity(session, "bundle", `Purchased bundle "${bundle.name}" (${bundle.gameIds.length} games, simulated)`, null, bundle.name);
  publish({ type: "bundle.purchased", entity: "order", entityId: String(order._id), actorId: session.id });
  return { orderId: String(order._id), totalCents: bundle.totalCents, games: bundle.gameIds.length };
}
