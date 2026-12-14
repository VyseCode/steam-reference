import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { listWishlist } from "@/lib/domain/wishlist";
export async function GET() {
  return withErrors(async () => {
    const session = await requireUser();
    return ok(await listWishlist(session));
  });
}
