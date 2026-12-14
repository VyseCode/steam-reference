import { withErrors, ok } from "@/lib/errors";
import { getFeatured, listGenres } from "@/lib/domain/games";
export async function GET(req: Request) {
  return withErrors(async () => {
    const url = new URL(req.url);
    const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit") ?? 6) || 6));
    const [featured, meta] = await Promise.all([getFeatured(limit), listGenres()]);
    return ok({ featured, ...meta });
  });
}
