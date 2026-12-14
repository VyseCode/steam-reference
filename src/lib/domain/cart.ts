import { connectDB } from "../db";
import { CartItem, Game, LibraryItem, Order, User, type CartDoc, type GameDoc } from "../../models";
import type { SessionUser } from "../auth";
import { badRequest, conflict, notFound } from "../errors";
import { effectivePrice, type CartView } from "./types";
import { publish } from "../events";
import { recordActivity } from "./activity";
import { isTestCard } from "./validation";

export async function getCart(session: SessionUser): Promise<CartView> {
  await connectDB();
  const items = await CartItem.find({ userId: session.id }).sort({ createdAt: -1 }).lean() as unknown as CartDoc[];
  if (!items.length) return { items: [], subtotalCents: 0, totalCents: 0, savingsCents: 0 };
  const games = await Game.find({ _id: { $in: items.map((i) => i.gameId) } }).select("slug title priceCents discountPct hue1 hue2").lean() as unknown as GameDoc[];
  const byId = new Map(games.map((g) => [String(g._id), g]));
  const view = items.map((i) => {
    const g = byId.get(String(i.gameId));
    return {
      id: String(i._id), gameId: String(i.gameId), slug: g?.slug ?? "", title: g?.title ?? "Unknown",
      priceCents: g?.priceCents ?? 0, discountPct: g?.discountPct ?? 0,
      effectiveCents: g ? effectivePrice(g.priceCents, g.discountPct) : 0, hue1: g?.hue1 ?? 210, hue2: g?.hue2 ?? 260,
    };
  }).filter((v) => v.slug);
  const subtotal = view.reduce((s, v) => s + v.priceCents, 0);
  const total = view.reduce((s, v) => s + v.effectiveCents, 0);
  return { items: view, subtotalCents: subtotal, totalCents: total, savingsCents: subtotal - total };
}
export async function addToCart(session: SessionUser, gameId: string) {
  await connectDB();
  const game = await Game.findById(gameId).select("_id title").lean();
  if (!game) throw notFound("Game not found");
  const owned = await LibraryItem.findOne({ userId: session.id, gameId, hidden: { $ne: true } }).select("_id").lean();
  if (owned) throw conflict("You already own this game");
  const existing = await CartItem.findOne({ userId: session.id, gameId }).lean();
  if (existing) throw conflict("Game already in cart");
  const item = await CartItem.create({ userId: session.id, gameId });
  publish({ type: "cart.item_added", entity: "cartItem", entityId: String(item._id), actorId: session.id });
  return getCart(session);
}
export async function removeFromCart(session: SessionUser, gameId: string) {
  await connectDB();
  const res = await CartItem.deleteOne({ userId: session.id, gameId });
  if (!res.deletedCount) throw notFound("Cart item not found");
  return getCart(session);
}
export async function checkout(session: SessionUser, input: { method: "wallet" | "card"; cardNumber?: string }) {
  await connectDB();
  const cart = await getCart(session);
  if (!cart.items.length) throw badRequest("Cart is empty");
  if (input.method === "card" && !isTestCard(input.cardNumber)) throw badRequest("Use the simulated test card 4242 4242 4242 4242");
  const user = await User.findById(session.id).select("walletCents").lean() as { walletCents: number } | null;
  if (!user) throw notFound("User not found");
  if (input.method === "wallet" && user.walletCents < cart.totalCents) throw badRequest("Insufficient wallet balance (simulated). Top up or pay by test card.");
  const orderItems = cart.items.map((i) => ({ gameId: i.gameId, title: i.title, priceCents: i.effectiveCents }));
  const order = await Order.create({
    userId: session.id, items: orderItems, subtotalCents: cart.subtotalCents,
    discountCents: cart.savingsCents, totalCents: cart.totalCents, paymentMethod: input.method,
  });
  if (input.method === "wallet" && cart.totalCents > 0) {
    await User.findByIdAndUpdate(session.id, { $inc: { walletCents: -cart.totalCents } });
  }
  for (const item of cart.items) {
    await LibraryItem.findOneAndUpdate(
      { userId: session.id, gameId: item.gameId },
      { $setOnInsert: { userId: session.id, gameId: item.gameId, source: "purchase" }, $set: { hidden: false } },
      { upsert: true },
    );
    await recordActivity(session, "purchase", `Purchased ${item.title} (simulated)`, item.gameId, item.title);
  }
  await CartItem.deleteMany({ userId: session.id });
  publish({ type: "order.completed", entity: "order", entityId: String(order._id), actorId: session.id, payload: { totalCents: cart.totalCents, method: input.method } });
  return { orderId: String(order._id), totalCents: cart.totalCents, savingsCents: cart.savingsCents, items: cart.items.length, method: input.method };
}
