import { getPresentation } from "@/features/presentation/service";
import { getSessionUserId } from "@/lib/session";

const NO_STORE = { "cache-control": "no-store" };

/**
 * Phones following a presentation poll this about once a second. It carries
 * only the pairs revealed so far. 404 for non-members and missing groups.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/groups/[id]/presentation">) {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ error: "Please sign in to continue." }, { status: 401, headers: NO_STORE });

  const { id } = await ctx.params;
  const dto = await getPresentation(userId, id);
  if (!dto) return Response.json({ error: "That group does not exist." }, { status: 404, headers: NO_STORE });
  return Response.json(dto, { headers: NO_STORE });
}
