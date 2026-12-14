import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { bundleCreateSchema } from "@/lib/domain/validation";
import { createBundle, listBundles } from "@/lib/domain/bundles";
export async function GET() {
  return withErrors(async () => {
    const session = await requireUser();
    return ok(await listBundles(session));
  });
}
export async function POST(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const body = bundleCreateSchema.parse(await req.json().catch(() => ({})));
    return ok(await createBundle(session, body.name, body.gameIds), undefined, 201);
  });
}
