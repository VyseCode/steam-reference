import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { checkoutSchema } from "@/lib/domain/validation";
import { checkout } from "@/lib/domain/cart";
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = checkoutSchema.parse(await req.json().catch(() => ({})));
    return ok(await checkout(session, body), undefined, 201);
  });
}
