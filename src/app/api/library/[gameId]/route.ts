import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { hideFromLibrary } from "@/lib/domain/library";
import { objectId } from "@/lib/domain/validation";
export async function DELETE(_req: Request, ctx: { params: Promise<{ gameId: string }> }) {
  return withErrors(async () => {
    const { gameId } = await ctx.params;
    objectId.parse(gameId);
    const session = await requireUser();
    return ok(await hideFromLibrary(session, gameId));
  });
}
