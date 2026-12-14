import { withErrors, ok } from "@/lib/errors";
import { registerSchema } from "@/lib/domain/validation";
import { registerUser } from "@/lib/domain/users";
import { setSessionCookie } from "@/lib/auth";
export async function POST(req: Request) {
  return withErrors(async () => {
    const body = registerSchema.parse(await req.json().catch(() => ({})));
    const { user, token } = await registerUser(body);
    await setSessionCookie(token);
    return ok(user, undefined, 201);
  });
}
