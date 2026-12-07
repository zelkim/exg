import type { ShoppingSearchResponse } from "@/features/shopping/contract";
import { searchShopping } from "@/features/shopping/service";
import { getSessionUserId } from "@/lib/session";

const STATUS = { VALIDATION: 400, UNAUTHENTICATED: 401, RATE_LIMITED: 429, UPSTREAM: 502 } as const;

/** GET /api/shopping/search?q=<query>. Signed-in only. */
export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return Response.json(
      { ok: false, error: { code: "UNAUTHENTICATED", message: "Sign in to search." } } satisfies ShoppingSearchResponse,
      { status: 401 },
    );
  }
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const result = await searchShopping(userId, query);
  return Response.json(result, {
    status: result.ok ? 200 : STATUS[result.error.code],
    headers: { "cache-control": "private, no-store" },
  });
}
