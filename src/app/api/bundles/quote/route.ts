import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { bundleQuoteSchema } from "@/lib/domain/validation";
import { quoteBundle } from "@/lib/domain/bundles";
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = bundleQuoteSchema.parse(await req.json().catch(() => ({})));
    return ok(await quoteBundle(session, body.gameIds));
  });
}
