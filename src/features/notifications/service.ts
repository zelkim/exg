import { namesDrawnEmail, reminderEmail } from "@/emails";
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

/** "Come see who you got" to every member. Safe to call more than once. */
export async function sendNamesDrawnEmails(groupId: string): Promise<number> {
  const group = await db.group.findUnique({
    where: { id: groupId },
    select: { name: true, status: true, memberships: { select: { user: { select: { id: true, email: true } } } } },
  });
  if (!group || group.status !== "DRAWN") return 0;
  const results = await Promise.all(
    group.memberships.map(({ user }) =>
      sendOnce("NAMES_DRAWN", groupId, user, () => namesDrawnEmail({ url: groupUrl(groupId), groupName: group.name })),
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
