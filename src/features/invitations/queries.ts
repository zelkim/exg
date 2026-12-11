import "server-only";
import { getSessionUserId } from "@/lib/session";
import type { InvitationViewDTO, JoinLinkViewDTO } from "./contract";
import * as service from "./service";

/** Works signed out. Null when the token is unknown. */
export async function getInvitationByToken(token: string): Promise<InvitationViewDTO | null> {
  return service.getInvitationByToken(token, await getSessionUserId());
}

/** Works signed out. Null when the share link is unknown or was reset. */
export async function getJoinLinkView(token: string): Promise<JoinLinkViewDTO | null> {
  return service.getJoinLinkView(token, await getSessionUserId());
}
