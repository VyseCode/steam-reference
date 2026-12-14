import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { walletTopupSchema } from "@/lib/domain/validation";
import { topupWallet } from "@/lib/domain/users";
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = walletTopupSchema.parse(await req.json().catch(() => ({})));
    const user = await topupWallet(session, body.amountCents);
    return ok(user);
  });
}
