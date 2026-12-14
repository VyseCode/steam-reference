import { connectDB } from "../db";
import type { Types } from "mongoose";
import { Game, HelpfulVote, LibraryItem, Review, type ReviewDoc } from "../../models";
import type { SessionUser } from "../auth";
import { badRequest, notFound } from "../errors";
import { iso } from "../serialize";
import { publish } from "../events";
import type { ReviewView } from "./types";
import { recordActivity } from "./activity";

async function recomputeRating(gameId: string) {
  const [total, pos] = await Promise.all([
    Review.countDocuments({ gameId }),
    Review.countDocuments({ gameId, recommend: true }),
  ]);
  const pct = total ? Math.round((pos / total) * 100) : 0;
  await Game.findByIdAndUpdate(gameId, { $set: { ratingPct: pct, reviewCount: total } });
}
export async function listReviews(gameId: string, session: SessionUser | null, page: number, limit: number) {
  await connectDB();
  const [total, docs] = await Promise.all([
    Review.countDocuments({ gameId }),
    Review.find({ gameId }).sort({ helpfulCount: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);
  const rows = docs as unknown as ReviewDoc[];
  let voted = new Set<string>();
  if (session && rows.length) {
    const votes = await HelpfulVote.find({ userId: session.id, reviewId: { $in: rows.map((r) => r._id) } }).select("reviewId").lean();
    voted = new Set((votes as unknown as { reviewId: unknown }[]).map((v) => String(v.reviewId)));
  }
  const items: ReviewView[] = rows.map((r) => ({
    id: String(r._id), username: r.username, recommend: r.recommend, body: r.body,
    playtimeMinutes: r.playtimeMinutes, helpfulCount: r.helpfulCount, createdAt: iso(r.createdAt),
    mine: !!session && String(r.userId) === session.id, voted: voted.has(String(r._id)),
  }));
  return { items, total };
}
export async function createReview(session: SessionUser, gameId: string, input: { recommend: boolean; body: string }) {
  await connectDB();
  const game = await Game.findById(gameId).select("title").lean();
  if (!game) throw notFound("Game not found");
  const lib = await LibraryItem.findOne({ userId: session.id, gameId }).select("playtimeMinutes").lean();
  const playtimeMinutes = (lib as { playtimeMinutes?: number } | null)?.playtimeMinutes ?? 0;
  const review = await Review.findOneAndUpdate(
    { userId: session.id, gameId },
    { $set: { recommend: input.recommend, body: input.body, playtimeMinutes, username: session.username }, $setOnInsert: { userId: session.id, gameId } },
    { upsert: true, new: true },
  ).lean();
  await recomputeRating(gameId);
  await recordActivity(session, "review", `${input.recommend ? "Recommended" : "Did not recommend"} ${(game as { title: string }).title}`, gameId, (game as { title: string }).title);
  publish({ type: "review.created", entity: "review", entityId: String((review as ReviewDoc)._id), actorId: session.id });
  const r = review as unknown as ReviewDoc;
  return { id: String(r._id), username: r.username, recommend: r.recommend, body: r.body, playtimeMinutes: r.playtimeMinutes, helpfulCount: r.helpfulCount, createdAt: iso(r.createdAt), mine: true, voted: false };
}
export async function toggleHelpful(session: SessionUser, reviewId: string) {
  await connectDB();
  const review = await Review.findById(reviewId).select("_id").lean();
  if (!review) throw notFound("Review not found");
  const existing = await HelpfulVote.findOne({ userId: session.id, reviewId }).lean();
  if (existing) {
    await HelpfulVote.deleteOne({ _id: (existing as { _id: Types.ObjectId })._id });
    await Review.findByIdAndUpdate(reviewId, { $inc: { helpfulCount: -1 } });
    return { voted: false };
  }
  await HelpfulVote.create({ userId: session.id, reviewId });
  await Review.findByIdAndUpdate(reviewId, { $inc: { helpfulCount: 1 } });
  return { voted: true };
}
export { badRequest };
