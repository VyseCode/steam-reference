import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { objectId } from "@/lib/domain/validation";
import { revokeShare } from "@/lib/domain/family";
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return withErrors(async () => {
    const { id } = await ctx.params;
    objectId.parse(id);
    const session = await requireUser();
    return ok(await revokeShare(session, id));
  });
}
