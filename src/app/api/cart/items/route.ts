import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { cartAddSchema } from "@/lib/domain/validation";
import { addToCart, removeFromCart } from "@/lib/domain/cart";
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = cartAddSchema.parse(await req.json().catch(() => ({})));
    return ok(await addToCart(session, body.gameId), undefined, 201);
  });
}
export async function DELETE(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const url = new URL(req.url);
    const gameId = url.searchParams.get("gameId") ?? "";
    return ok(await removeFromCart(session, gameId));
  });
}
