import { connectDB } from "../db";
import { Game, LibraryItem, User, type GameDoc, type LibraryDoc } from "../../models";
import { getUserByUsername, toPublic } from "./users";
import { listUserActivity } from "./activity";
import { notFound } from "../errors";
import type { SessionUser } from "../auth";

export async function getProfile(username: string, viewer: SessionUser | null) {
  await connectDB();
  const user = await getUserByUsername(username);
  const isSelf = !!viewer && viewer.id === String(user._id);
  const limited = user.privacy === "private" && !isSelf;
  const base = toPublic(user);
  if (limited) {
    return { user: { ...base, bio: "", walletCents: 0 }, limited: true, stats: null, showcase: [], recent: [], games: [] };
  }
  const [libItems, recent] = await Promise.all([
    LibraryItem.find({ userId: user._id, hidden: { $ne: true } }).sort({ lastPlayedAt: -1 }).limit(100).lean() as unknown as LibraryDoc[],
    listUserActivity(String(user._id), 15),
  ]);
  const games = libItems.length ? await Game.find({ _id: { $in: libItems.map((i) => i.gameId) } }).select("slug title hue1 hue2 achievements").lean() as unknown as GameDoc[] : [];
  const byId = new Map(games.map((g) => [String(g._id), g]));
  const totalPlaytime = libItems.reduce((s, i) => s + i.playtimeMinutes, 0);
  let unlockedTotal = 0; let possibleTotal = 0;
  const showcase: { gameTitle: string; slug: string; name: string; key: string; rarityPct: number; hue1: number; hue2: number }[] = [];
  for (const item of libItems) {
    const g = byId.get(String(item.gameId));
    if (!g) continue;
    possibleTotal += g.achievements?.length ?? 0;
    unlockedTotal += item.unlockedAchievements?.length ?? 0;
    for (const u of item.unlockedAchievements ?? []) {
      const ach = (g.achievements ?? []).find((a) => a.key === u.key);
      if (ach) showcase.push({ gameTitle: g.title, slug: g.slug, name: ach.name, key: ach.key, rarityPct: ach.rarityPct, hue1: g.hue1, hue2: g.hue2 });
    }
  }
  showcase.sort((a, b) => a.rarityPct - b.rarityPct);
  const completionPct = possibleTotal ? Math.round((unlockedTotal / possibleTotal) * 100) : 0;
  return {
    user: base, limited: false,
    stats: { gamesOwned: libItems.length, totalPlaytimeMinutes: totalPlaytime, achievementsUnlocked: unlockedTotal, achievementsPossible: possibleTotal, completionPct },
    showcase: showcase.slice(0, 6),
    recent,
    games: libItems.slice(0, 12).map((i) => { const g = byId.get(String(i.gameId)); return { slug: g?.slug ?? "", title: g?.title ?? "", hue1: g?.hue1 ?? 210, hue2: g?.hue2 ?? 260, playtimeMinutes: i.playtimeMinutes }; }).filter((g) => g.slug),
  };
}
export async function userExists(username: string) {
  await connectDB();
  const u = await User.findOne({ username: username.toLowerCase() }).select("_id").lean();
  return !!u;
}
export { notFound };
