import "server-only";
import { getSessionUserId } from "@/lib/session";
import type { InvitationViewDTO } from "./contract";
import * as service from "./service";

/** Works signed out. Null when the token is unknown. */
export async function getInvitationByToken(token: string): Promise<InvitationViewDTO | null> {
  return service.getInvitationByToken(token, await getSessionUserId());
}
