"use server";

import type { ActionResult } from "@/features/shared/result";
import { runAction } from "@/lib/session";
import * as service from "./service";

/** Organizer only, once everyone has answered. Draws names and emails every member. */
export async function drawNames(input: { groupId: string }): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.drawNames(userId, input));
}

/** Organizer only, after the draw. Everyone gets someone new and sees the reveal again. */
export async function reshuffleNames(input: { groupId: string }): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.reshuffleNames(userId, input));
}
