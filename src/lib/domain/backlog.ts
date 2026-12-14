import { connectDB } from "../db";
import { BacklogItem, Game, LibraryItem, type BacklogDoc, type GameDoc } from "../../models";
import type { SessionUser } from "../auth";
import { notFound } from "../errors";
import { publish } from "../events";
import { recordActivity } from "./activity";

export type BacklogView = {
  id: string; gameId: string; slug: string; title: string; genre: string; hue1: number; hue2: number;
  status: string; goalMinutes: number; note: string; owned: boolean; playtimeMinutes: number; progressPct: number;
};
export async function listBacklog(session: SessionUser): Promise<BacklogView[]> {
  await connectDB();
  const items = await BacklogItem.find({ userId: session.id }).sort({ updatedAt: -1 }).limit(200).lean() as unknown as BacklogDoc[];
  if (!items.length) return [];
  const [games, lib] = await Promise.all([
    Game.find({ _id: { $in: items.map((i) => i.gameId) } }).select("slug title genre hue1 hue2").lean() as unknown as GameDoc[],
    LibraryItem.find({ userId: session.id, gameId: { $in: items.map((i) => i.gameId) } }).select("gameId playtimeMinutes").lean() as unknown as { gameId: unknown; playtimeMinutes: number }[],
  ]);
  const gBy = new Map(games.map((g) => [String(g._id), g]));
  const lBy = new Map(lib.map((l) => [String(l.gameId), l.playtimeMinutes]));
  return items.map((i) => {
    const g = gBy.get(String(i.gameId));
    const played = lBy.get(String(i.gameId)) ?? 0;
    return {
      id: String(i._id), gameId: String(i.gameId), slug: g?.slug ?? "", title: g?.title ?? "Unknown",
      genre: g?.genre ?? "", hue1: g?.hue1 ?? 210, hue2: g?.hue2 ?? 260,
      status: i.status, goalMinutes: i.goalMinutes, note: i.note,
      owned: lBy.has(String(i.gameId)), playtimeMinutes: played,
      progressPct: i.goalMinutes > 0 ? Math.min(100, Math.round((played / i.goalMinutes) * 100)) : 0,
    };
  }).filter((v) => v.slug);
}
export async function upsertBacklog(session: SessionUser, input: { gameId: string; status: string; goalMinutes: number; note: string }) {
  await connectDB();
  const game = await Game.findById(input.gameId).select("title").lean() as { title: string } | null;
  if (!game) throw notFound("Game not found");
  const item = await BacklogItem.findOneAndUpdate(
    { userId: session.id, gameId: input.gameId },
    { $set: { status: input.status, goalMinutes: input.goalMinutes, note: input.note }, $setOnInsert: { userId: session.id, gameId: input.gameId } },
    { upsert: true, new: true },
  ).lean() as unknown as BacklogDoc;
  await recordActivity(session, "backlog", `Backlog: ${game.title} → ${input.status}${input.goalMinutes ? ` (goal ${input.goalMinutes}m)` : ""}`, input.gameId, game.title);
  publish({ type: "backlog.upserted", entity: "backlogItem", entityId: String(item._id), actorId: session.id });
  return listBacklog(session);
}
export async function patchBacklog(session: SessionUser, id: string, patch: { status?: string; goalMinutes?: number; note?: string }) {
  await connectDB();
  const item = await BacklogItem.findOneAndUpdate({ _id: id, userId: session.id }, { $set: patch }, { new: true }).lean();
  if (!item) throw notFound("Backlog item not found");
  return listBacklog(session);
}
export async function deleteBacklog(session: SessionUser, id: string) {
  await connectDB();
  const res = await BacklogItem.deleteOne({ _id: id, userId: session.id });
  if (!res.deletedCount) throw notFound("Backlog item not found");
  return listBacklog(session);
}
