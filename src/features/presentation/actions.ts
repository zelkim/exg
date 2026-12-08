"use server";

import type { ActionResult } from "@/features/shared/result";
import { runAction } from "@/lib/session";
import type { GoToStepInput, PresentationDTO, StartPresentationInput } from "./contract";
import * as service from "./service";

/** Organizer only, on or after event day. Starts (or restarts) the show at the title card. */
export async function startPresentation(input: StartPresentationInput): Promise<ActionResult<PresentationDTO>> {
  return runAction("onboarded", (userId) => service.startPresentation(userId, input), { revalidate: false });
}

/** Organizer only. Moves the show to an absolute step and returns what to show. */
export async function goToStep(input: GoToStepInput): Promise<ActionResult<PresentationDTO>> {
  return runAction("onboarded", (userId) => service.goToStep(userId, input), { revalidate: false });
}
