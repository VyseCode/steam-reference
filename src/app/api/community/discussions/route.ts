import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { pageQuery, pageMeta } from "@/lib/pagination";
import { createDiscussion, listDiscussions } from "@/lib/domain/community";
import { discussionCreateSchema } from "@/lib/domain/validation";
export async function GET(req: Request) {
  return withErrors(async () => {
    const url = new URL(req.url);
    const q = pageQuery.parse(Object.fromEntries(url.searchParams));
    const gameId = url.searchParams.get("gameId") ?? undefined;
    const { items, total } = await listDiscussions(gameId, q.page, q.limit);
    return ok(items, pageMeta(total, q.page, q.limit));
  });
}
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = discussionCreateSchema.parse(await req.json().catch(() => ({})));
    return ok(await createDiscussion(session, body), undefined, 201);
  });
}
