import { withErrors, ok } from "@/lib/errors";
import { listFeed } from "@/lib/domain/activity";
export async function GET(req: Request) {
  return withErrors(async () => {
    const url = new URL(req.url);
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? 20) || 20));
    const { items, nextCursor } = await listFeed(url.searchParams.get("cursor") ?? undefined, limit);
    return ok(items, { nextCursor });
  });
}
