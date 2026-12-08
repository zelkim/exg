import { MIN_MEMBERS } from "@/features/groups/contract";
import { groupReadyHostEmail, groupReadyMemberEmail, namesDrawnEmail, reminderEmail } from "@/emails";
import { toPerson, personSelect } from "@/lib/people";
import type { EmailType } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { isUniqueViolation } from "@/lib/prisma-errors";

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
      memberships: { select: { user: { select: { id: true, email: true } } } },
    },
  });
  if (!group || group.status !== "DRAWN") return 0;
  const organizer = toPerson(group.owner).username;
  const results = await Promise.all(
    group.memberships.map(({ user }) =>
      sendOnce("NAMES_DRAWN", groupId, user, () =>
        namesDrawnEmail({ url: groupUrl(groupId), groupName: group.name, organizer, reshuffled }),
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
      memberships: { select: { user: { select: { id: true, email: true } } } },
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
          ? groupReadyHostEmail({ url: groupUrl(groupId), groupName: group.name, memberCount })
          : groupReadyMemberEmail({ url: `${env.appUrl}/wishlist`, groupName: group.name, organizer }),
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
      memberships: { select: { user: { select: { id: true, email: true } } } },
      emailLogs: { where: { type: "EVENT_REMINDER" }, select: { userId: true } },
    },
  });
  let sent = 0;
  for (const group of groups) {
    const done = new Set(group.emailLogs.map((l) => l.userId));
    for (const { user } of group.memberships) {
      if (done.has(user.id)) continue;
      const didSend = await sendOnce("EVENT_REMINDER", group.id, user, () =>
        reminderEmail({ url: groupUrl(group.id), groupName: group.name, eventAt: group.eventAt!, drawn: group.status === "DRAWN" }),
      );
      if (didSend) sent++;
    }
  }
  return sent;
}
