import { z } from "zod";
import { groupIdSchema } from "@/features/groups/schema";
import { MAX_INVITES_PER_REQUEST } from "@/features/groups/contract";

export const tokenSchema = z.object({ token: z.string().trim().min(1, "Missing invitation.").max(128) });
export const removeMemberSchema = z.object({ groupId: groupIdSchema, memberId: z.string().trim().min(1).max(64) });
export const invitationIdSchema = z.object({ invitationId: z.string().trim().min(1).max(64) });
export const inviteSchema = z.object({
  groupId: groupIdSchema,
  emails: z
    .array(z.string())
    .min(1, "Add at least one email.")
    .max(MAX_INVITES_PER_REQUEST, `Invite up to ${MAX_INVITES_PER_REQUEST} people at a time.`),
});
