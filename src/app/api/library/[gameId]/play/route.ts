import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { playSession } from "@/lib/domain/library";
import { objectId, playSchema } from "@/lib/domain/validation";
export async function POST(req: Request, ctx: { params: Promise<{ gameId: string }> }) {
  return withErrors(async () => {
    const { gameId } = await ctx.params;
    objectId.parse(gameId);
    const session = await requireUser();
    const body = playSchema.parse(await req.json().catch(() => ({})));
    return ok(await playSession(session, gameId, body.minutes));
  });
}
