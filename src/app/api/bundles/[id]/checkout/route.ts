import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { checkoutSchema, objectId } from "@/lib/domain/validation";
import { checkoutBundle } from "@/lib/domain/bundles";
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return withErrors(async () => {
    const { id } = await ctx.params;
    objectId.parse(id);
    const session = await requireUser();
    const body = checkoutSchema.parse(await req.json().catch(() => ({})));
    return ok(await checkoutBundle(session, id, body), undefined, 201);
  });
}
