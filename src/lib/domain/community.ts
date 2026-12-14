import { connectDB } from "../db";
import { DiscussionPost, Game, type DiscussionDoc } from "../../models";
import type { SessionUser } from "../auth";
import { notFound } from "../errors";
import { iso } from "../serialize";
import { publish } from "../events";
import { recordActivity } from "./activity";

export async function listDiscussions(gameId: string | undefined, page: number, limit: number) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (gameId) filter.gameId = gameId;
  const [total, docs] = await Promise.all([
    DiscussionPost.countDocuments(filter),
    DiscussionPost.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);
  return {
    items: (docs as unknown as DiscussionDoc[]).map((d) => ({
      id: String(d._id), username: d.username, title: d.title, body: d.body,
      gameId: d.gameId ? String(d.gameId) : null, gameTitle: d.gameTitle, createdAt: iso(d.createdAt),
    })),
    total,
  };
}
export async function createDiscussion(session: SessionUser, input: { title: string; body: string; gameId?: string }) {
  await connectDB();
  let gameTitle = "";
  if (input.gameId) {
    const game = await Game.findById(input.gameId).select("title").lean() as { title: string } | null;
    if (!game) throw notFound("Game not found");
    gameTitle = game.title;
  }
  const post = await DiscussionPost.create({ userId: session.id, username: session.username, title: input.title, body: input.body, gameId: input.gameId ?? null, gameTitle });
  await recordActivity(session, "discussion", `Posted "${input.title}"${gameTitle ? ` in ${gameTitle}` : ""}`, input.gameId ?? null, gameTitle);
  publish({ type: "discussion.created", entity: "discussion", entityId: String(post._id), actorId: session.id });
  const d = post as unknown as DiscussionDoc;
  return { id: String(d._id), username: d.username, title: d.title, body: d.body, gameId: d.gameId ? String(d.gameId) : null, gameTitle: d.gameTitle, createdAt: iso(d.createdAt) };
}
