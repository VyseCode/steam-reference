import { connectDB } from "../db";
import { ActivityEvent, type ActivityDoc } from "../../models";
import type { SessionUser } from "../auth";
import { decodeCursor, encodeCursor } from "../pagination";
import { iso } from "../serialize";
import { badRequest } from "../errors";

export async function recordActivity(session: SessionUser, type: ActivityDoc["type"], text: string, gameId?: string | null, gameTitle = "") {
  await connectDB();
  await ActivityEvent.create({
    userId: session.id, username: session.username, type, text,
    gameId: gameId ?? null, gameTitle,
  });
}
export async function listFeed(cursorRaw: string | undefined, limit: number) {
  await connectDB();
  const lim = Math.min(50, Math.max(1, limit));
  const filter: Record<string, unknown> = {};
  if (cursorRaw) {
    const c = decodeCursor(cursorRaw);
    if (!c) throw badRequest("Invalid cursor");
    filter.$or = [{ createdAt: { $lt: c.createdAt } }, { createdAt: c.createdAt, _id: { $lt: c.id } }];
  }
  const docs = await ActivityEvent.find(filter).sort({ createdAt: -1, _id: -1 }).limit(lim + 1).lean();
  const rows = docs as unknown as ActivityDoc[];
  const hasMore = rows.length > lim;
  const page = hasMore ? rows.slice(0, lim) : rows;
  const last = page[page.length - 1];
  return {
    items: page.map((a) => ({
      id: String(a._id), username: a.username, type: a.type, text: a.text,
      gameId: a.gameId ? String(a.gameId) : null, gameTitle: a.gameTitle, createdAt: iso(a.createdAt),
    })),
    nextCursor: hasMore && last ? encodeCursor(last.createdAt as Date, String(last._id)) : null,
  };
}
export async function listUserActivity(userId: string, limit = 20) {
  await connectDB();
  const docs = await ActivityEvent.find({ userId }).sort({ createdAt: -1, _id: -1 }).limit(Math.min(50, limit)).lean();
  return (docs as unknown as ActivityDoc[]).map((a) => ({
    id: String(a._id), type: a.type, text: a.text, gameTitle: a.gameTitle, createdAt: iso(a.createdAt),
  }));
}
