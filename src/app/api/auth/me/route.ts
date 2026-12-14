import { withErrors, ok } from "@/lib/errors";
import { getSessionUser, requireUser } from "@/lib/auth";
import { getMe, patchMe } from "@/lib/domain/users";
import { patchMeSchema } from "@/lib/domain/validation";
export async function GET() {
  return withErrors(async () => {
    const session = await getSessionUser();
    const user = await getMe(session);
    return ok({ user });
  });
}
export async function PATCH(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = patchMeSchema.parse(await req.json().catch(() => ({})));
    const user = await patchMe(session, body);
    return ok(user);
  });
}
