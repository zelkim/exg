"use server";

import type { ActionResult } from "@/features/shared/result";
import { runAction } from "@/lib/session";
import type { CreateGroupInput, UpdateGroupInput } from "./contract";
import * as service from "./service";

/** Creates the group with you as organizer and emails the invitees. */
export async function createGroup(input: CreateGroupInput): Promise<ActionResult<{ groupId: string }>> {
  return runAction("onboarded", (userId) => service.createGroup(userId, input));
}

/** Organizer only. Name, date and budget stay editable after the draw. */
export async function updateGroup(input: UpdateGroupInput): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.updateGroup(userId, input));
}

/** Organizer only. Permanently deletes the group for everyone. */
export async function deleteGroup(input: { groupId: string }): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.deleteGroup(userId, input));
}

/** Call when the reveal has finished playing, so it only plays once. */
export async function markRevealSeen(input: { groupId: string }): Promise<ActionResult> {
  // Only the home list needs refreshing; re-rendering the group page mid-reveal would cut it short.
  return runAction("onboarded", (userId) => service.markRevealSeen(userId, input), { revalidate: "home" });
}
