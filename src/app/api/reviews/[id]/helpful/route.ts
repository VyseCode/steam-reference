import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { toggleHelpful } from "@/lib/domain/reviews";
import { objectId } from "@/lib/domain/validation";
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return withErrors(async () => {
    const { id } = await ctx.params;
    objectId.parse(id);
    const session = await requireUser();
    const result = await toggleHelpful(session, id);
    return ok(result);
  });
}
