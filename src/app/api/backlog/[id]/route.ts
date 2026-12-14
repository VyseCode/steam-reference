import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { backlogPatchSchema, objectId } from "@/lib/domain/validation";
import { deleteBacklog, patchBacklog } from "@/lib/domain/backlog";
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return withErrors(async () => {
    const { id } = await ctx.params;
    objectId.parse(id);
    const session = await requireUser();
    const body = backlogPatchSchema.parse(await req.json().catch(() => ({})));
    return ok(await patchBacklog(session, id, body));
  });
}
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return withErrors(async () => {
    const { id } = await ctx.params;
    objectId.parse(id);
    const session = await requireUser();
    return ok(await deleteBacklog(session, id));
  });
}
