import { withErrors, ok } from "@/lib/errors";
import { gameListQuery } from "@/lib/domain/validation";
import { listGames, listGenres } from "@/lib/domain/games";
import { pageMeta } from "@/lib/pagination";
export async function GET(req: Request) {
  return withErrors(async () => {
    const url = new URL(req.url);
    const q = gameListQuery.parse(Object.fromEntries(url.searchParams));
    const { items, total } = await listGames(q);
    return ok(items, pageMeta(total, q.page, q.limit));
  });
}
export async function HEAD() { return new Response(null, { status: 200 }); }
export { listGenres as _listGenres };
