import { withErrors, ok } from "@/lib/errors";
import { clearSessionCookie } from "@/lib/auth";
export async function POST() {
  return withErrors(async () => {
    await clearSessionCookie();
    return ok({ loggedOut: true });
  });
}
