import { withErrors, ok } from "@/lib/errors";
import { loginSchema } from "@/lib/domain/validation";
import { loginUser } from "@/lib/domain/users";
import { setSessionCookie } from "@/lib/auth";
export async function POST(req: Request) {
  return withErrors(async () => {
    const body = loginSchema.parse(await req.json().catch(() => ({})));
    const { user, token } = await loginUser(body);
    await setSessionCookie(token);
    return ok(user);
  });
}
