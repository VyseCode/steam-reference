import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { getCart } from "@/lib/domain/cart";
export async function GET() {
  return withErrors(async () => {
    const session = await requireUser();
    return ok(await getCart(session));
  });
}
