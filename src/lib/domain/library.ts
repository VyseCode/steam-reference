import { connectDB } from "../db";
import { Game, LibraryItem, type GameDoc, type LibraryDoc } from "../../models";
import type { SessionUser } from "../auth";
import { badRequest, conflict, notFound } from "../errors";
import { iso } from "../serialize";
import { publish } from "../events";
import { recordActivity } from "./activity";
import type { LibraryView } from "./types";

function toView(item: LibraryDoc, game: GameDoc | undefined): LibraryView {
  const unlocked = (item.unlockedAchievements ?? []).map((a) => a.key);
  return {
    id: String(item._id), gameId: String(item.gameId), slug: game?.slug ?? "", title: game?.title ?? "Unknown",
    genre: game?.genre ?? "", hue1: game?.hue1 ?? 210, hue2: game?.hue2 ?? 260,
    installed: item.installed, playtimeMinutes: item.playtimeMinutes, lastPlayedAt: iso(item.lastPlayedAt),
    unlockedKeys: unlocked, achievementTotal: game?.achievements?.length ?? 0, source: item.source,
  };
}
export async function listLibrary(session: SessionUser, opts: { q?: string; installedOnly?: boolean; sort?: string }) {
  await connectDB();
  const filter: Record<string, unknown> = { userId: session.id, hidden: { $ne: true } };
  if (opts.installedOnly) filter.installed = true;
  const sort: Record<string, 1 | -1> = opts.sort === "playtime" ? { playtimeMinutes: -1 } : opts.sort === "title" ? { createdAt: 1 } : { lastPlayedAt: -1, createdAt: -1 };
  const items = await LibraryItem.find(filter).sort(sort).limit(200).lean() as unknown as LibraryDoc[];
  if (!items.length) return [];
  const games = await Game.find({ _id: { $in: items.map((i) => i.gameId) } }).select("slug title genre hue1 hue2 achievements").lean() as unknown as GameDoc[];
  const byId = new Map(games.map((g) => [String(g._id), g]));
  let views = items.map((i) => toView(i, byId.get(String(i.gameId)))).filter((v) => v.slug);
  if (opts.q && opts.q.trim().length >= 2) {
    const q = opts.q.trim().toLowerCase();
    views = views.filter((v) => v.title.toLowerCase().includes(q) || v.genre.toLowerCase().includes(q));
  }
  if (opts.sort === "title") views.sort((a, b) => a.title.localeCompare(b.title));
  return views;
}
async function ownedItem(session: SessionUser, gameId: string) {
  await connectDB();
  const item = await LibraryItem.findOne({ userId: session.id, gameId, hidden: { $ne: true } }).lean() as LibraryDoc | null;
  if (!item) throw notFound("Game not in your library");
  return item;
}
export async function setInstalled(session: SessionUser, gameId: string, installed: boolean) {
  const item = await ownedItem(session, gameId);
  const updated = await LibraryItem.findByIdAndUpdate(item._id, { $set: { installed } }, { new: true }).lean() as unknown as LibraryDoc;
  const game = await Game.findById(gameId).select("title slug genre hue1 hue2 achievements").lean() as unknown as GameDoc | null;
  await recordActivity(session, installed ? "install" : "install", `${installed ? "Installed" : "Uninstalled"} ${game?.title ?? "a game"} (simulated)`, gameId, game?.title ?? "");
  publish({ type: installed ? "library.installed" : "library.uninstalled", entity: "libraryItem", entityId: String(item._id), actorId: session.id });
  return toView(updated, game ?? undefined);
}
export async function playSession(session: SessionUser, gameId: string, minutes: number) {
  const item = await ownedItem(session, gameId);
  if (!item.installed) throw badRequest("Install the game first (simulated install)");
  const updated = await LibraryItem.findByIdAndUpdate(item._id, { $inc: { playtimeMinutes: minutes }, $set: { lastPlayedAt: new Date() } }, { new: true }).lean() as unknown as LibraryDoc;
  const game = await Game.findById(gameId).select("title slug genre hue1 hue2 achievements").lean() as unknown as GameDoc | null;
  await recordActivity(session, "play", `Played ${game?.title ?? "a game"} for ${minutes}m (simulated)`, gameId, game?.title ?? "");
  publish({ type: "library.played", entity: "libraryItem", entityId: String(item._id), actorId: session.id, payload: { minutes } });
  return toView(updated, game ?? undefined);
}
export async function unlockAchievement(session: SessionUser, gameId: string, key: string) {
  const item = await ownedItem(session, gameId);
  const game = await Game.findById(gameId).lean() as unknown as GameDoc | null;
  if (!game) throw notFound("Game not found");
  const ach = (game.achievements ?? []).find((a) => a.key === key);
  if (!ach) throw notFound("Achievement not found");
  if ((item.unlockedAchievements ?? []).some((a) => a.key === key)) throw conflict("Achievement already unlocked");
  const updated = await LibraryItem.findByIdAndUpdate(item._id, { $push: { unlockedAchievements: { key, unlockedAt: new Date() } } }, { new: true }).lean() as unknown as LibraryDoc;
  await recordActivity(session, "achievement", `Unlocked "${ach.name}" in ${game.title} (simulated)`, gameId, game.title);
  publish({ type: "achievement.unlocked", entity: "libraryItem", entityId: String(item._id), actorId: session.id, payload: { key } });
  return toView(updated, game);
}
export async function hideFromLibrary(session: SessionUser, gameId: string) {
  const item = await ownedItem(session, gameId);
  await LibraryItem.findByIdAndUpdate(item._id, { $set: { hidden: true, installed: false } });
  return { hidden: true };
}
