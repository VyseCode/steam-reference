import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { unlockAchievement } from "@/lib/domain/library";
import { objectId } from "@/lib/domain/validation";
import { z } from "zod";
export async function POST(_req: Request, ctx: { params: Promise<{ gameId: string; key: string }> }) {
  return withErrors(async () => {
    const { gameId, key } = await ctx.params;
    objectId.parse(gameId);
    z.string().min(1).max(80).parse(key);
    const session = await requireUser();
    return ok(await unlockAchievement(session, gameId, key));
  });
}
