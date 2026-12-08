"use server";

import type { ActionResult } from "@/features/shared/result";
import { runAction } from "@/lib/session";
import type { AcceptResultDTO, InviteResultDTO, ReadyOutcomeDTO } from "./contract";
import * as service from "./service";

/** Organizer only, while GATHERING. Returns GROUP_LOCKED after the draw. */
export async function inviteToGroup(input: { groupId: string; emails: string[] }): Promise<ActionResult<InviteResultDTO>> {
  return runAction("onboarded", (userId) => service.inviteToGroup(userId, input));
}

/** Organizer only. Sends the email again (rate limited). */
export async function resendInvitation(input: { invitationId: string }): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.resendInvitation(userId, input));
}

/** Organizer only. May leave the group ready to draw if this was the last pending invite. */
export async function revokeInvitation(input: { invitationId: string }): Promise<ActionResult<ReadyOutcomeDTO>> {
  return runAction("onboarded", (userId) => service.revokeInvitation(userId, input));
}

/** Signed-in invitee (onboarded). Joins the group; may leave it ready to draw. */
export async function acceptInvitation(input: { token: string }): Promise<ActionResult<AcceptResultDTO>> {
  return runAction("onboarded", (userId) => service.acceptInvitation(userId, input));
}

/** Signed-in invitee (onboarded). May leave the group ready to draw for the remaining members. */
export async function declineInvitation(input: { token: string }): Promise<ActionResult<ReadyOutcomeDTO>> {
  return runAction("onboarded", (userId) => service.declineInvitation(userId, input));
}
