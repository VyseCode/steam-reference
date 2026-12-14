import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { backlogUpsertSchema } from "@/lib/domain/validation";
import { listBacklog, upsertBacklog } from "@/lib/domain/backlog";
export async function GET() {
  return withErrors(async () => {
    const session = await requireUser();
    return ok(await listBacklog(session));
  });
}
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = backlogUpsertSchema.parse(await req.json().catch(() => ({})));
    return ok(await upsertBacklog(session, body), undefined, 201);
  });
}
