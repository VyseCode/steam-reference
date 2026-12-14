import { withErrors, ok } from "@/lib/errors";
import { getGameBySlug } from "@/lib/domain/games";
import { getSessionUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { LibraryItem, WishlistItem, CartItem } from "@/models";
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  return withErrors(async () => {
    const { slug } = await ctx.params;
    const game = await getGameBySlug(slug);
    const session = await getSessionUser();
    let owned = false, wishlisted = false, inCart = false;
    if (session) {
      await connectDB();
      const [o, w, c] = await Promise.all([
        LibraryItem.findOne({ userId: session.id, gameId: game.id, hidden: { $ne: true } }).select("_id").lean(),
        WishlistItem.findOne({ userId: session.id, gameId: game.id }).select("_id").lean(),
        CartItem.findOne({ userId: session.id, gameId: game.id }).select("_id").lean(),
      ]);
      owned = !!o; wishlisted = !!w; inCart = !!c;
    }
    return ok({ ...game, owned, wishlisted, inCart });
  });
}
