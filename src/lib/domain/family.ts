import { connectDB } from "../db";
import { FamilyShare, Game, LibraryItem, User } from "../../models";
import type { Types } from "mongoose";
import type { SessionUser } from "../auth";
import { badRequest, conflict, notFound } from "../errors";
import { publish } from "../events";
import { recordActivity } from "./activity";
import { iso } from "../serialize";

export const MAX_SHARES = 5;
export async function shareGame(session: SessionUser, borrowerUsername: string, gameId: string) {
  await connectDB();
  if (borrowerUsername.toLowerCase() === session.username.toLowerCase()) throw badRequest("You cannot share a game with yourself");
  const borrower = await User.findOne({ username: borrowerUsername.toLowerCase() }).select("_id username").lean() as { _id: unknown; username: string } | null;
  if (!borrower) throw notFound("Borrower user not found");
  const game = await Game.findById(gameId).select("title").lean() as { title: string } | null;
  if (!game) throw notFound("Game not found");
  const owned = await LibraryItem.findOne({ userId: session.id, gameId, hidden: { $ne: true } }).select("_id").lean();
  if (!owned) throw notFound("You do not own this game");
  const activeCount = await FamilyShare.countDocuments({ ownerId: session.id, status: "active" });
  if (activeCount >= MAX_SHARES) throw conflict(`Family sharing slot limit reached (${MAX_SHARES} simulated slots)`);
  const existing = await FamilyShare.findOne({ ownerId: session.id, borrowerId: borrower._id as Types.ObjectId, gameId }).lean();
  if (existing && (existing as { status: string }).status === "active") throw conflict("Already sharing this game with that user");
  let share;
  if (existing) {
    share = await FamilyShare.findByIdAndUpdate((existing as { _id: unknown })._id, { $set: { status: "active" } }, { new: true }).lean();
  } else {
    share = await FamilyShare.create({ ownerId: session.id, borrowerId: borrower._id as Types.ObjectId, gameId, status: "active" });
  }
  await LibraryItem.findOneAndUpdate(
    { userId: borrower._id as Types.ObjectId, gameId },
    { $setOnInsert: { userId: borrower._id as Types.ObjectId, gameId, source: "family", sharedFromUserId: session.id } },
    { upsert: true },
  );
  await recordActivity(session, "family", `Shared ${game.title} with ${borrower.username} (simulated family sharing)`, gameId, game.title);
  publish({ type: "family.shared", entity: "familyShare", entityId: String((share as { _id: unknown })._id), actorId: session.id });
  return listFamily(session);
}
export async function revokeShare(session: SessionUser, shareId: string) {
  await connectDB();
  const share = await FamilyShare.findOne({ _id: shareId, ownerId: session.id }).lean() as { _id: unknown; borrowerId: unknown; gameId: unknown; status: string } | null;
  if (!share) throw notFound("Share not found");
  await FamilyShare.findByIdAndUpdate(share._id, { $set: { status: "revoked" } });
  await LibraryItem.deleteOne({ userId: share.borrowerId as Types.ObjectId, gameId: share.gameId as Types.ObjectId, source: "family" });
  publish({ type: "family.revoked", entity: "familyShare", entityId: String(share._id), actorId: session.id });
  return listFamily(session);
}
export async function listFamily(session: SessionUser) {
  await connectDB();
  const [outgoing, incoming] = await Promise.all([
    FamilyShare.find({ ownerId: session.id }).sort({ createdAt: -1 }).limit(50).lean(),
    FamilyShare.find({ borrowerId: session.id }).sort({ createdAt: -1 }).limit(50).lean(),
  ]);
  const userIds = [...new Set([...(outgoing as unknown as { borrowerId: unknown }[]).map((s) => String(s.borrowerId)), ...(incoming as unknown as { ownerId: unknown }[]).map((s) => String(s.ownerId))])];
  const gameIds = [...new Set([...(outgoing as unknown as { gameId: unknown }[]).map((s) => String(s.gameId)), ...(incoming as unknown as { gameId: unknown }[]).map((s) => String(s.gameId))])];
  const [users, games] = await Promise.all([
    userIds.length ? User.find({ _id: { $in: userIds } }).select("username").lean() : [],
    gameIds.length ? Game.find({ _id: { $in: gameIds } }).select("title slug").lean() : [],
  ]);
  const uBy = new Map((users as unknown as { _id: unknown; username: string }[]).map((u) => [String(u._id), u.username]));
  const gBy = new Map((games as unknown as { _id: unknown; title: string; slug: string }[]).map((g) => [String(g._id), g]));
  const map = (s: { _id: unknown; status: string; gameId: unknown; createdAt: Date }, otherId: unknown) => ({
    id: String(s._id), status: s.status, otherUsername: uBy.get(String(otherId)) ?? "unknown",
    gameId: String(s.gameId), gameTitle: gBy.get(String(s.gameId))?.title ?? "", gameSlug: gBy.get(String(s.gameId))?.slug ?? "",
    createdAt: iso(s.createdAt),
  });
  return {
    outgoing: (outgoing as unknown as { _id: unknown; status: string; gameId: unknown; borrowerId: unknown; createdAt: Date }[]).map((s) => map(s, s.borrowerId)),
    incoming: (incoming as unknown as { _id: unknown; status: string; gameId: unknown; ownerId: unknown; createdAt: Date }[]).map((s) => map(s, s.ownerId)),
    slotsUsed: (outgoing as unknown as { status: string }[]).filter((s) => s.status === "active").length,
    slotsMax: MAX_SHARES,
  };
}
