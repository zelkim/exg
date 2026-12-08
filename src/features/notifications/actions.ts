"use server";

import type { ActionResult } from "@/features/shared/result";
import type { IsoDateTime } from "@/features/shared/types";
import { runAction } from "@/lib/session";
import * as service from "./service";

/** Emails your recipient, without saying who asked, to fill in their empty wishlist. Once a day. */
export async function nudgeRecipientWishlist(input: { groupId: string }): Promise<ActionResult<{ sentAt: IsoDateTime }>> {
  return runAction("onboarded", (userId) => service.nudgeRecipientWishlist(userId, input), { revalidate: false });
}
