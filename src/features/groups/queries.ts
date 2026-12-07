import "server-only";
import { getSessionUserId } from "@/lib/session";
import type { GroupViewDTO, HomeDTO } from "./contract";
import * as service from "./service";

/** Your groups (newest activity first) and invitations waiting for you. */
export async function getHome(): Promise<HomeDTO> {
  const userId = await getSessionUserId();
  if (!userId) return { groups: [], invitations: [] };
  return service.getHome(userId);
}

/** Null when the group does not exist or you are not a member. */
export async function getGroupView(groupId: string): Promise<GroupViewDTO | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  return service.getGroupView(userId, groupId);
}
