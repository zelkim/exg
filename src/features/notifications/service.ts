import { MIN_MEMBERS } from "@/features/groups/contract";
import { groupReadyHostEmail, groupReadyMemberEmail, namesDrawnEmail, reminderEmail, wishlistNudgeEmail } from "@/emails";
import { groupRefSchema } from "@/features/groups/schema";
import { fail, ok, type ActionResult } from "@/features/shared/result";
import type { IsoDateTime } from "@/features/shared/types";
import { toPerson, personSelect } from "@/lib/people";
import type { EmailType } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { validationFailure } from "@/lib/validation";

export const REMINDER_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

export const groupUrl = (groupId: string) => `${env.appUrl}/groups/${groupId}`;

/**
 * Claims the (type, group, user) slot in the email log. Only the caller that
 * inserts the row sends the email, so retries and restarts never double-send.
 */
async function claim(type: EmailType, groupId: string, userId: string): Promise<boolean> {
  try {
    await db.emailLog.create({ data: { type, groupId, userId } });
    return true;
  } catch (error) {
    if (isUniqueViolation(error)) return false;
    throw error;
  }
}

async function release(type: EmailType, groupId: string, userId: string) {
  await db.emailLog.deleteMany({ where: { type, groupId, userId } });
}

async function sendOnce(
  type: EmailType,
  groupId: string,
  user: { id: string; email: string },
  render: () => { subject: string; html: string; text: string },
): Promise<boolean> {
  if (!(await claim(type, groupId, user.id))) return false;
  try {
    await sendEmail({ to: user.email, ...render() });
    return true;
  } catch (error) {
    // Free the slot so a later run can try again.
    await release(type, groupId, user.id);
    console.error(`[notifications] ${type} email to user ${user.id} failed`, error);
    return false;
  }
}

/**
 * "Come see who you got" to every member, after the draw or a reshuffle.
 * Safe to call more than once: each member gets it once per draw.
 */
export async function sendNamesDrawnEmails(groupId: string, { reshuffled = false } = {}): Promise<number> {
  const group = await db.group.findUnique({
    where: { id: groupId },
    select: {
      name: true,
      status: true,
      owner: { select: personSelect },
      memberships: { select: { user: { select: { id: true, email: true, username: true } } } },
    },
  });
  if (!group || group.status !== "DRAWN") return 0;
  const organizer = toPerson(group.owner).username;
  const results = await Promise.all(
    group.memberships.map(({ user }) =>
      sendOnce("NAMES_DRAWN", groupId, user, () =>
        namesDrawnEmail({ url: groupUrl(groupId), groupName: group.name, organizer, reshuffled, name: user.username }),
      ),
    ),
  );
  return results.filter(Boolean).length;
}

/**
 * Everyone has answered. The organizer is asked to draw names; everyone else
 * hears that the draw is coming. Once per member until the group gets new
 * invites; does nothing unless the group is still ready.
 */
export async function sendGroupReadyEmails(groupId: string): Promise<number> {
  const group = await db.group.findUnique({
    where: { id: groupId },
    select: {
      name: true,
      status: true,
      ownerId: true,
      owner: { select: personSelect },
      memberships: { select: { user: { select: { id: true, email: true, username: true } } } },
      _count: { select: { invitations: { where: { status: "PENDING" } } } },
    },
  });
  if (!group || group.status !== "GATHERING" || group._count.invitations > 0) return 0;
  if (group.memberships.length < MIN_MEMBERS) return 0;
  const organizer = toPerson(group.owner).username;
  const memberCount = group.memberships.length;
  const results = await Promise.all(
    group.memberships.map(({ user }) =>
      sendOnce("GROUP_READY", groupId, user, () =>
        user.id === group.ownerId
          ? groupReadyHostEmail({ url: groupUrl(groupId), groupName: group.name, memberCount, name: user.username })
          : groupReadyMemberEmail({ url: `${env.appUrl}/wishlist`, groupName: group.name, organizer, name: user.username }),
      ),
    ),
  );
  return results.filter(Boolean).length;
}

/** Emails members of every group whose eventAt is within the next 3 days, once each. */
export async function sendDueReminders(now = new Date()): Promise<number> {
  const groups = await db.group.findMany({
    where: { eventAt: { gt: now, lte: new Date(now.getTime() + REMINDER_WINDOW_MS) } },
    select: {
      id: true,
      name: true,
      eventAt: true,
      status: true,
      memberships: { select: { user: { select: { id: true, email: true, username: true } } } },
      emailLogs: { where: { type: "EVENT_REMINDER" }, select: { userId: true } },
    },
  });
  let sent = 0;
  for (const group of groups) {
    const done = new Set(group.emailLogs.map((l) => l.userId));
    for (const { user } of group.memberships) {
      if (done.has(user.id)) continue;
      const didSend = await sendOnce("EVENT_REMINDER", group.id, user, () =>
        reminderEmail({ url: groupUrl(group.id), groupName: group.name, eventAt: group.eventAt!, drawn: group.status === "DRAWN", name: user.username }),
      );
      if (didSend) sent++;
    }
  }
  return sent;
}

/** A giver can remind their recipient about an empty wishlist once per this long. */
export const WISHLIST_NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;

/**
 * When the signed-in giver last reminded their recipient in this group, if it
 * still counts against the cooldown. The log is keyed by the recipient, and
 * only one person in a group draws them, so this is always the giver's own.
 */
export async function lastWishlistNudgeAt(groupId: string, recipientId: string, now = new Date()): Promise<Date | null> {
  const log = await db.emailLog.findUnique({
    where: { type_groupId_userId: { type: "WISHLIST_NUDGE", groupId, userId: recipientId } },
    select: { createdAt: true },
  });
  if (!log || now.getTime() - log.createdAt.getTime() >= WISHLIST_NUDGE_COOLDOWN_MS) return null;
  return log.createdAt;
}

/**
 * The giver asks us to email their recipient, whose wishlist is empty, to add
 * some ideas. Anonymous: the email never names the giver, and nothing is shown
 * to the recipient in the app. Once per cooldown per recipient and group.
 */
export async function nudgeRecipientWishlist(
  userId: string,
  input: unknown,
  now = new Date(),
): Promise<ActionResult<{ sentAt: IsoDateTime }>> {
  const parsed = groupRefSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { groupId } = parsed.data;

  const assignment = await db.assignment.findUnique({
    where: { groupId_giverId: { groupId, giverId: userId } },
    select: {
      group: { select: { name: true, status: true } },
      receiver: { select: { id: true, email: true, username: true, _count: { select: { wishlistItems: true } } } },
    },
  });
  if (!assignment || assignment.group.status !== "DRAWN") return fail("NOT_FOUND", "That group does not exist.");
  const { receiver, group } = assignment;
  if (receiver._count.wishlistItems > 0) return fail("CONFLICT", "They’ve already added to their wishlist.");

  // An old nudge no longer blocks a new one.
  await db.emailLog.deleteMany({
    where: {
      type: "WISHLIST_NUDGE",
      groupId,
      userId: receiver.id,
      createdAt: { lte: new Date(now.getTime() - WISHLIST_NUDGE_COOLDOWN_MS) },
    },
  });
  if (!(await claim("WISHLIST_NUDGE", groupId, receiver.id))) {
    return fail("RATE_LIMITED", "You already sent a reminder today. You can send another tomorrow.");
  }
  try {
    await sendEmail({ to: receiver.email, ...wishlistNudgeEmail({ url: `${env.appUrl}/wishlist`, groupName: group.name, name: receiver.username }) });
  } catch (error) {
    await release("WISHLIST_NUDGE", groupId, receiver.id);
    console.error(`[notifications] WISHLIST_NUDGE email to user ${receiver.id} failed`, error);
    return fail("UPSTREAM", "We couldn’t send the reminder. Try again in a bit.");
  }
  const sentAt = await lastWishlistNudgeAt(groupId, receiver.id, now);
  return ok({ sentAt: (sentAt ?? now).toISOString() });
}
