import { withErrors, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { listLibrary } from "@/lib/domain/library";
export async function GET(req: Request) {
  return withErrors(async () => {
    const session = await requireUser();
    const url = new URL(req.url);
    const items = await listLibrary(session, {
      q: url.searchParams.get("q") ?? undefined,
      installedOnly: url.searchParams.get("installed") === "1",
      sort: url.searchParams.get("sort") ?? undefined,
    });
    return ok(items);
  });
}
