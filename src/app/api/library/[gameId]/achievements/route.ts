import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Game, LibraryItem } from "@/models";
import { notFound } from "@/lib/errors";
import { objectId } from "@/lib/domain/validation";
export async function GET(_req: Request, ctx: { params: Promise<{ gameId: string }> }) {
  return withErrors(async () => {
    const { gameId } = await ctx.params;
    objectId.parse(gameId);
    const session = await requireUser();
    await connectDB();
    const item = await LibraryItem.findOne({ userId: session.id, gameId, hidden: { $ne: true } }).select("unlockedAchievements").lean() as { unlockedAchievements?: { key: string }[] } | null;
    if (!item) throw notFound("Game not in your library");
    const game = await Game.findById(gameId).select("achievements title").lean() as { title: string; achievements: { key: string; name: string; description: string; rarityPct: number }[] } | null;
    if (!game) throw notFound("Game not found");
    const unlocked = new Set((item.unlockedAchievements ?? []).map((a) => a.key));
    return ok({
      title: game.title,
      achievements: (game.achievements ?? []).map((a) => ({ ...a, unlocked: unlocked.has(a.key) })),
    });
  });
}
