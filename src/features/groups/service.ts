import { lockGroup } from "@/features/draw/service";
import { addInvitations, joinLinkUrl, sendInvitationEmails } from "@/features/invitations/service";
import { lastWishlistNudgeAt } from "@/features/notifications/service";
import { getGroupPresentation } from "@/features/presentation/service";
import { fail, ok, okVoid, type ActionResult } from "@/features/shared/result";
import { toWishlistItemDTO } from "@/features/wishlist/service";
import { db } from "@/lib/db";
import { groupIconEntry } from "@/illustrations/groups/manifest";
import { personSelect, toPerson } from "@/lib/people";
import { validationFailure } from "@/lib/validation";
import type {
  CreateGroupInput,
  GroupMemberDTO,
  GroupSummaryDTO,
  GroupViewDTO,
  HomeDTO,
  InvitationForMeDTO,
  UpdateGroupInput,
} from "./contract";
import { createGroupSchema, emailSchema, groupRefSchema, updateGroupSchema } from "./schema";

const iso = (date: Date | null) => date?.toISOString() ?? null;

export async function createGroup(userId: string, input: CreateGroupInput): Promise<ActionResult<{ groupId: string }>> {
  const parsed = createGroupSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { name, icon, eventAt, budget, inviteEmails } = parsed.data;

  // createGroup has nowhere to report skipped addresses, so a typo fails the form instead.
  const invalid = inviteEmails.find((email) => !emailSchema.safeParse(email).success);
  if (invalid !== undefined) {
    const message = `"${invalid}" is not a valid email address.`;
    return fail("VALIDATION", message, { inviteEmails: message });
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return fail("UNAUTHENTICATED", "Please sign in again.");

  const { groupId, invitationIds } = await db.$transaction(async (tx) => {
    const group = await tx.group.create({
      data: {
        name,
        icon: icon ?? null,
        eventAt: eventAt ?? null,
        budget: budget ?? null,
        ownerId: userId,
        memberships: { create: { userId, role: "OWNER", joinedVia: "OWNER" } },
      },
    });
    const invites = await addInvitations(tx, {
      groupId: group.id,
      inviterId: userId,
      inviterEmail: user.email,
      emails: inviteEmails,
    });
    return { groupId: group.id, invitationIds: invites.invitationIds };
  });
  await sendInvitationEmails(invitationIds);
  return ok({ groupId });
}

async function ownedGroup(userId: string, groupId: string) {
  const group = await db.group.findUnique({
    where: { id: groupId },
    select: { id: true, ownerId: true, memberships: { where: { userId }, select: { id: true } } },
  });
  if (!group || group.memberships.length === 0) return fail("NOT_FOUND", "That group does not exist.");
  if (group.ownerId !== userId) return fail("FORBIDDEN", "Only the organizer can change this group.");
  return null;
}

/** Organizer only. Name, icon, date and budget stay editable after the draw. */
export async function updateGroup(userId: string, input: UpdateGroupInput): Promise<ActionResult> {
  const parsed = updateGroupSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { groupId, name, icon, eventAt, budget } = parsed.data;
  const refused = await ownedGroup(userId, groupId);
  if (refused) return refused;
  await db.group.update({ where: { id: groupId }, data: { name, icon, eventAt, budget } });
  return okVoid();
}

/** Organizer only. Permanently deletes the group for everyone. */
export async function deleteGroup(userId: string, input: { groupId: string }): Promise<ActionResult> {
  const parsed = groupRefSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const refused = await ownedGroup(userId, parsed.data.groupId);
  if (refused) return refused;
  await db.$transaction(async (tx) => {
    // Wait for any in-flight accept/draw on this group before removing it.
    await lockGroup(tx, parsed.data.groupId);
    await tx.group.delete({ where: { id: parsed.data.groupId } });
  });
  return okVoid();
}

export async function markRevealSeen(userId: string, input: { groupId: string }): Promise<ActionResult> {
  const parsed = groupRefSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const updated = await db.membership.updateMany({
    // revealSeenAt: null keeps the first time it was seen.
    where: { groupId: parsed.data.groupId, userId, revealSeenAt: null, group: { status: "DRAWN" } },
    data: { revealSeenAt: new Date() },
  });
  if (updated.count === 0) {
    const exists = await db.membership.count({ where: { groupId: parsed.data.groupId, userId } });
    if (!exists) return fail("NOT_FOUND", "That group does not exist.");
  }
  return okVoid();
}

export async function getHome(userId: string): Promise<HomeDTO> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return { groups: [], invitations: [] };

  const memberships = await db.membership.findMany({
    where: { userId },
    orderBy: { group: { updatedAt: "desc" } },
    include: {
      group: {
        include: {
          _count: { select: { memberships: true, invitations: { where: { status: "PENDING" } } } },
          memberships: { orderBy: { joinedAt: "asc" }, take: 5, include: { user: { select: personSelect } } },
        },
      },
    },
  });

  const groups: GroupSummaryDTO[] = memberships.map(({ group, revealSeenAt }) => ({
    id: group.id,
    name: group.name,
    icon: groupIconEntry(group.icon).slug,
    status: group.status,
    eventAt: iso(group.eventAt),
    budget: group.budget,
    memberCount: group._count.memberships,
    pendingCount: group._count.invitations,
    memberPreview: group.memberships.map((m) => toPerson(m.user)),
    isOwner: group.ownerId === userId,
    hasUnseenReveal: group.status === "DRAWN" && revealSeenAt === null,
  }));

  const invites = await db.invitation.findMany({
    where: {
      email: user.email.toLowerCase(),
      status: "PENDING",
      group: { status: "GATHERING", memberships: { none: { userId } } },
    },
    orderBy: { lastSentAt: "desc" },
    include: { invitedBy: { select: personSelect }, group: { include: { _count: { select: { memberships: true } } } } },
  });
  const invitations: InvitationForMeDTO[] = invites.map((i) => ({
    token: i.token,
    groupId: i.groupId,
    groupName: i.group.name,
    groupIcon: groupIconEntry(i.group.icon).slug,
    invitedBy: toPerson(i.invitedBy),
    memberCount: i.group._count.memberships,
    eventAt: iso(i.group.eventAt),
    budget: i.group.budget,
  }));

  return { groups, invitations };
}

/**
 * Null when the group does not exist or the viewer is not a member. After the
 * draw this includes ONLY the viewer's own recipient. The only other reader of
 * the assignment table is presentation mode (src/features/presentation), which
 * opens on event day and reveals pairs one at a time.
 */
export async function getGroupView(userId: string, groupId: string): Promise<GroupViewDTO | null> {
  if (typeof groupId !== "string" || groupId.length === 0 || groupId.length > 64) return null;
  const group = await db.group.findUnique({
    where: { id: groupId },
    include: { memberships: { orderBy: { joinedAt: "asc" }, include: { user: { select: personSelect } } } },
  });
  const me = group?.memberships.find((m) => m.userId === userId);
  if (!group || !me) return null;

  const members: GroupMemberDTO[] = group.memberships.map((m) => ({
    ...toPerson(m.user),
    isOwner: m.userId === group.ownerId,
    isYou: m.userId === userId,
  }));
  const base = {
    id: group.id,
    name: group.name,
    icon: groupIconEntry(group.icon).slug,
    eventAt: iso(group.eventAt),
    budget: group.budget,
    isOwner: group.ownerId === userId,
    members,
    createdAt: group.createdAt.toISOString(),
  };

  if (group.status === "GATHERING") {
    const [pending, myWishlistCount] = await Promise.all([
      db.invitation.findMany({ where: { groupId, status: "PENDING" }, orderBy: { createdAt: "asc" } }),
      db.wishlistItem.count({ where: { userId } }),
    ]);
    const accounts = await db.user.findMany({
      where: { email: { in: pending.map((p) => p.email), mode: "insensitive" } },
      select: personSelect,
    });
    const byEmail = new Map(accounts.map((a) => [a.email.toLowerCase(), a]));
    return {
      ...base,
      status: "GATHERING",
      pending: pending.map((p) => {
        const account = byEmail.get(p.email);
        return { id: p.id, email: p.email, person: account ? toPerson(account) : null, lastSentAt: p.lastSentAt.toISOString() };
      }),
      myWishlistCount,
      joinLink: group.ownerId === userId && group.joinToken ? joinLinkUrl(group.joinToken) : null,
    };
  }

  const assignment = await db.assignment.findUnique({
    where: { groupId_giverId: { groupId, giverId: userId } },
    select: { receiver: { select: { ...personSelect, wishlistItems: { orderBy: { position: "asc" } } } } },
  });
  if (!assignment) throw new Error(`Drawn group ${groupId} has no assignment for a member`);
  const { wishlistItems, ...recipient } = assignment.receiver;
  return {
    ...base,
    status: "DRAWN",
    drawnAt: (group.drawnAt ?? group.updatedAt).toISOString(),
    revealSeen: me.revealSeenAt !== null,
    recipient: toPerson(recipient),
    recipientWishlist: wishlistItems.map(toWishlistItemDTO),
    wishlistNudgedAt:
      wishlistItems.length === 0 ? iso(await lastWishlistNudgeAt(group.id, recipient.id)) : null,
    presentation: await getGroupPresentation(group.id, group.eventAt, group.drawnAt),
  };
}
