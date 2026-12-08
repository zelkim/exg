import "server-only";
import { cache } from "react";
import { getSessionUserId } from "@/lib/session";
import type { PresentationDTO } from "./contract";
import * as service from "./service";

/** Null when signed out, the group does not exist, or you are not a member. */
export const getPresentation = cache(async (groupId: string): Promise<PresentationDTO | null> => {
  const userId = await getSessionUserId();
  if (!userId) return null;
  return service.getPresentation(userId, groupId);
});
