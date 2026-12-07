"use server";

import { ok, type ActionResult } from "@/features/shared/result";
import { runAction } from "@/lib/session";
import type { AvatarDTO, UsernameCheckDTO } from "./contract";
import * as service from "./service";

/** Live availability check while typing. Never fails for a taken name. */
export async function checkUsername(username: string): Promise<ActionResult<UsernameCheckDTO>> {
  return runAction("signed-in", async (userId) => ok(await service.checkUsername(userId, username)), { revalidate: false });
}

/** Sets the username and marks onboarding finished. The picture is optional. */
export async function completeOnboarding(input: { username: string }): Promise<ActionResult> {
  return runAction("signed-in", (userId) => service.completeOnboarding(userId, input));
}

export async function updateUsername(input: { username: string }): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.updateUsername(userId, input));
}

/** FormData with the image under AVATAR_FIELD. Allowed during onboarding. */
export async function uploadAvatar(formData: FormData): Promise<ActionResult<AvatarDTO>> {
  return runAction("signed-in", (userId) => service.uploadAvatar(userId, formData));
}

export async function removeAvatar(): Promise<ActionResult> {
  return runAction("signed-in", (userId) => service.removeAvatar(userId));
}
