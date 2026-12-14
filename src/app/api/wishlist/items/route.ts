import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { cartAddSchema } from "@/lib/domain/validation";
import { addToWishlist, removeFromWishlist } from "@/lib/domain/wishlist";
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = cartAddSchema.parse(await req.json().catch(() => ({})));
    return ok(await addToWishlist(session, body.gameId), undefined, 201);
  });
}
export async function DELETE(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const url = new URL(req.url);
    return ok(await removeFromWishlist(session, url.searchParams.get("gameId") ?? ""));
  });
}
