import { withErrors, ok } from "@/lib/errors";
import { getSessionUser, requireUser } from "@/lib/auth";
import { pageQuery } from "@/lib/pagination";
import { pageMeta } from "@/lib/pagination";
import { getGameBySlug } from "@/lib/domain/games";
import { createReview, listReviews } from "@/lib/domain/reviews";
import { reviewCreateSchema } from "@/lib/domain/validation";
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  return withErrors(async () => {
    const { slug } = await ctx.params;
    const game = await getGameBySlug(slug);
    const url = new URL(req.url);
    const q = pageQuery.parse(Object.fromEntries(url.searchParams));
    const session = await getSessionUser();
    const { items, total } = await listReviews(game.id, session, q.page, q.limit);
    return ok(items, pageMeta(total, q.page, q.limit));
  });
}
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  return withErrors(async () => {
    const { slug } = await ctx.params;
    const game = await getGameBySlug(slug);
    const session = await requireUser();
    const body = reviewCreateSchema.parse(await req.json().catch(() => ({})));
    const review = await createReview(session, game.id, body);
    return ok(review, undefined, 201);
  });
}
