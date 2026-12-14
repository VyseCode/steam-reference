import { withErrors, ok } from "@/lib/errors";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/domain/profile";
import { z } from "zod";
export async function GET(_req: Request, ctx: { params: Promise<{ username: string }> }) {
  return withErrors(async () => {
    const { username } = await ctx.params;
    z.string().min(3).max(24).parse(username);
    const viewer = await getSessionUser();
    return ok(await getProfile(username, viewer));
  });
}
