import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { familyShareSchema } from "@/lib/domain/validation";
import { listFamily, shareGame } from "@/lib/domain/family";
export async function GET() {
  return withErrors(async () => {
    const session = await requireUser();
    return ok(await listFamily(session));
  });
}
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = familyShareSchema.parse(await req.json().catch(() => ({})));
    return ok(await shareGame(session, body.borrowerUsername, body.gameId), undefined, 201);
  });
}
