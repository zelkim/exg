import { randomBytes } from "node:crypto";
import { invitationEmail } from "@/emails";
import { lockGroup, maybeDraw } from "@/features/draw/service";
import { emailSchema } from "@/features/groups/schema";
import { sendNamesDrawnEmails } from "@/features/notifications/service";
import { fail, ok, okVoid, type ActionResult } from "@/features/shared/result";
import { groupIconEntry } from "@/illustrations/groups/manifest";
import { db, type Tx } from "@/lib/db";
import { afterResponse } from "@/lib/after-response";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { personSelect, toPerson } from "@/lib/people";
import { validationFailure } from "@/lib/validation";
import type { AcceptResultDTO, DrawOutcomeDTO, InvitationViewDTO, InviteResultDTO } from "./contract";
import { invitationIdSchema, inviteSchema, tokenSchema } from "./schema";

/** Minimum gap between two sends of the same invitation. */
export const RESEND_INTERVAL_MS = 60_000;

// Lock waits can queue behind other events on the same group.
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

export const newInviteToken = () => randomBytes(24).toString("base64url");
export const inviteUrl = (token: string) => `${env.appUrl}/invite/${token}`;

type Skipped = InviteResultDTO["skipped"][number];

/**
 * Creates (or re-opens) invitations inside the caller's transaction. The
 * caller must hold the group lock and have checked the group is GATHERING.
 */
export async function addInvitations(
  tx: Tx,
  input: { groupId: string; inviterId: string; inviterEmail: string; emails: string[] },
): Promise<{ invitationIds: string[]; invited: string[]; skipped: Skipped[] }> {
  const skipped: Skipped[] = [];
  const candidates: string[] = [];
  const seen = new Set<string>();
  for (const raw of input.emails) {
    const parsed = emailSchema.safeParse(raw);
    if (!parsed.success) {
      skipped.push({ email: String(raw).trim(), reason: "INVALID" });
      continue;
    }
    const email = parsed.data;
    if (email === input.inviterEmail.toLowerCase()) skipped.push({ email, reason: "SELF" });
    else if (seen.has(email)) skipped.push({ email, reason: "ALREADY_INVITED" });
    else candidates.push(email);
    seen.add(email);
  }

  const [members, existing] = await Promise.all([
    tx.membership.findMany({
      where: { groupId: input.groupId, user: { email: { in: candidates, mode: "insensitive" } } },
      select: { user: { select: { email: true } } },
    }),
    tx.invitation.findMany({ where: { groupId: input.groupId, email: { in: candidates } } }),
  ]);
  const memberEmails = new Set(members.map((m) => m.user.email.toLowerCase()));
  const existingByEmail = new Map(existing.map((i) => [i.email, i]));

  const invitationIds: string[] = [];
  const invited: string[] = [];
  for (const email of candidates) {
    const previous = existingByEmail.get(email);
    if (memberEmails.has(email) || previous?.status === "ACCEPTED") {
      skipped.push({ email, reason: "ALREADY_MEMBER" });
    } else if (previous?.status === "PENDING") {
      skipped.push({ email, reason: "ALREADY_INVITED" });
    } else {
      // New, or previously declined / revoked: (re)open it with a fresh token.
      const data = {
        token: newInviteToken(),
        status: "PENDING" as const,
        invitedById: input.inviterId,
        userId: null,
        respondedAt: null,
        lastSentAt: new Date(),
      };
      const row = previous
        ? await tx.invitation.update({ where: { id: previous.id }, data })
        : await tx.invitation.create({ data: { ...data, groupId: input.groupId, email } });
      invitationIds.push(row.id);
      invited.push(email);
    }
  }
  return { invitationIds, invited, skipped };
}

/** Emails each invitation. Call after the transaction that created them commits. */
export async function sendInvitationEmails(invitationIds: string[]): Promise<void> {
  if (invitationIds.length === 0) return;
  const invitations = await db.invitation.findMany({
    where: { id: { in: invitationIds }, status: "PENDING" },
    include: { group: true, invitedBy: { select: personSelect } },
  });
  // Sent after the response: a group can invite up to 30 people at once.
  await afterResponse(async () => {
    for (const invitation of invitations) {
      try {
        await sendEmail({
          to: invitation.email,
          ...invitationEmail({
            url: inviteUrl(invitation.token),
            inviterName: toPerson(invitation.invitedBy).username,
            groupName: invitation.group.name,
            eventAt: invitation.group.eventAt,
            budget: invitation.group.budget,
          }),
        });
      } catch (error) {
        console.error(`[invitations] email for invitation ${invitation.id} failed`, error);
      }
    }
  });
}

async function notifyIfDrawn(groupId: string, drawn: boolean) {
  if (!drawn) return;
  await afterResponse(async () => {
    try {
      await sendNamesDrawnEmails(groupId);
    } catch (error) {
      console.error(`[invitations] names-drawn emails for group ${groupId} failed`, error);
    }
  });
}

class Refusal extends Error {
  constructor(readonly result: ActionResult<never>) {
    super(result.ok ? "" : result.error.message);
  }
}
const refuse = (...args: Parameters<typeof fail>): never => {
  throw new Refusal(fail(...args));
};

/** Runs `work` in a transaction; a `refuse(...)` inside rolls back and becomes the result. */
async function inTransaction<T>(work: (tx: Tx) => Promise<T>): Promise<ActionResult<T>> {
  try {
    return ok(await db.$transaction(work, TX_OPTIONS));
  } catch (error) {
    if (error instanceof Refusal) return error.result;
    throw error;
  }
}

export async function inviteToGroup(userId: string, input: unknown): Promise<ActionResult<InviteResultDTO>> {
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { groupId, emails } = parsed.data;

  const result = await inTransaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    const membership = group && (await tx.membership.findUnique({ where: { groupId_userId: { groupId, userId } } }));
    if (!group || !membership) return refuse("NOT_FOUND", "That group does not exist.");
    if (group.ownerId !== userId) return refuse("FORBIDDEN", "Only the organizer can invite people.");
    if (group.status !== "GATHERING") return refuse("GROUP_LOCKED", "Names are already drawn, so the group is closed.");
    const inviter = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
    return addInvitations(tx, { groupId, inviterId: userId, inviterEmail: inviter.email, emails });
  });
  if (!result.ok) return result;
  await sendInvitationEmails(result.data.invitationIds);
  return ok({ invited: result.data.invited, skipped: result.data.skipped });
}

export async function resendInvitation(userId: string, input: unknown, now = new Date()): Promise<ActionResult> {
  const parsed = invitationIdSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const invitation = await db.invitation.findUnique({ where: { id: parsed.data.invitationId }, include: { group: true } });
  if (!invitation) return fail("NOT_FOUND", "That invitation does not exist.");
  if (invitation.group.ownerId !== userId) return fail("FORBIDDEN", "Only the organizer can resend invitations.");
  if (invitation.group.status !== "GATHERING") return fail("GROUP_LOCKED", "Names are already drawn.");
  if (invitation.status !== "PENDING") return fail("CONFLICT", "That invitation has already been answered.");

  // Conditional update: only one of several rapid clicks wins the slot.
  const claimed = await db.invitation.updateMany({
    where: { id: invitation.id, status: "PENDING", lastSentAt: { lte: new Date(now.getTime() - RESEND_INTERVAL_MS) } },
    data: { lastSentAt: now },
  });
  if (claimed.count === 0) return fail("RATE_LIMITED", "That invitation was just sent. Try again in a minute.");
  await sendInvitationEmails([invitation.id]);
  return okVoid();
}

export async function revokeInvitation(userId: string, input: unknown): Promise<ActionResult<DrawOutcomeDTO>> {
  const parsed = invitationIdSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const found = await db.invitation.findUnique({ where: { id: parsed.data.invitationId }, select: { groupId: true } });
  if (!found) return fail("NOT_FOUND", "That invitation does not exist.");

  const result = await inTransaction(async (tx) => {
    const group = await lockGroup(tx, found.groupId);
    if (!group) return refuse("NOT_FOUND", "That invitation does not exist.");
    if (group.ownerId !== userId) return refuse("FORBIDDEN", "Only the organizer can revoke invitations.");
    if (group.status !== "GATHERING") return refuse("GROUP_LOCKED", "Names are already drawn.");
    const invitation = await tx.invitation.findUniqueOrThrow({ where: { id: parsed.data.invitationId } });
    if (invitation.status === "REVOKED") return { drawn: false };
    if (invitation.status !== "PENDING") return refuse("CONFLICT", "That invitation has already been answered.");
    await tx.invitation.update({ where: { id: invitation.id }, data: { status: "REVOKED", respondedAt: new Date() } });
    return { drawn: await maybeDraw(tx, group.id) };
  });
  if (result.ok) await notifyIfDrawn(found.groupId, result.data.drawn);
  return result;
}

export async function acceptInvitation(userId: string, input: unknown): Promise<ActionResult<AcceptResultDTO>> {
  const parsed = tokenSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const found = await db.invitation.findUnique({ where: { token: parsed.data.token }, select: { groupId: true } });
  if (!found) return fail("NOT_FOUND", "This invitation link is not valid.");
  const { groupId } = found;

  const result = await inTransaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    if (!group) return refuse("NOT_FOUND", "This group no longer exists.");
    // Re-read under the lock: another request may have answered it meanwhile.
    const invitation = await tx.invitation.findUniqueOrThrow({ where: { token: parsed.data.token } });
    const membership = await tx.membership.findUnique({ where: { groupId_userId: { groupId, userId } } });

    if (invitation.status === "ACCEPTED") {
      if (invitation.userId === userId || membership) return { groupId, drawn: false };
      return refuse("CONFLICT", "This invitation has already been used.");
    }
    if (invitation.status === "REVOKED") return refuse("NOT_FOUND", "This invitation was withdrawn by the organizer.");
    if (group.status !== "GATHERING") return refuse("GROUP_LOCKED", "Names were already drawn in this group.");

    // The token is the capability: whoever presents it joins, whatever their sign-in email.
    if (!membership) await tx.membership.create({ data: { groupId, userId, role: "MEMBER" } });
    await tx.invitation.update({
      where: { id: invitation.id },
      data: { status: "ACCEPTED", userId, respondedAt: new Date() },
    });
    return { groupId, drawn: await maybeDraw(tx, groupId) };
  });
  if (result.ok) await notifyIfDrawn(groupId, result.data.drawn);
  return result;
}

export async function declineInvitation(userId: string, input: unknown): Promise<ActionResult<DrawOutcomeDTO>> {
  const parsed = tokenSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const found = await db.invitation.findUnique({ where: { token: parsed.data.token }, select: { groupId: true } });
  if (!found) return fail("NOT_FOUND", "This invitation link is not valid.");
  void userId; // Any signed-in holder of the token may answer it.

  const result = await inTransaction(async (tx) => {
    const group = await lockGroup(tx, found.groupId);
    if (!group) return refuse("NOT_FOUND", "This group no longer exists.");
    const invitation = await tx.invitation.findUniqueOrThrow({ where: { token: parsed.data.token } });
    if (invitation.status === "DECLINED") return { drawn: false };
    if (invitation.status === "ACCEPTED") return refuse("CONFLICT", "This invitation was already accepted.");
    if (invitation.status === "REVOKED") return refuse("NOT_FOUND", "This invitation was withdrawn by the organizer.");
    if (group.status !== "GATHERING") return refuse("GROUP_LOCKED", "Names were already drawn in this group.");
    await tx.invitation.update({ where: { id: invitation.id }, data: { status: "DECLINED", respondedAt: new Date() } });
    return { drawn: await maybeDraw(tx, group.id) };
  });
  if (result.ok) await notifyIfDrawn(found.groupId, result.data.drawn);
  return result;
}

/** Works signed out (viewerId null). Null when the token is unknown. */
export async function getInvitationByToken(token: string, viewerId: string | null): Promise<InvitationViewDTO | null> {
  if (typeof token !== "string" || token.length === 0 || token.length > 128) return null;
  const invitation = await db.invitation.findUnique({
    where: { token },
    include: {
      invitedBy: { select: personSelect },
      group: {
        include: {
          _count: { select: { memberships: true } },
          memberships: { orderBy: { joinedAt: "asc" }, take: 5, include: { user: { select: personSelect } } },
        },
      },
    },
  });
  if (!invitation) return null;
  const { group } = invitation;
  const viewerIsMember = viewerId
    ? (await db.membership.count({ where: { groupId: group.id, userId: viewerId } })) > 0
    : false;
  return {
    token: invitation.token,
    status: invitation.status,
    email: invitation.email,
    invitedBy: toPerson(invitation.invitedBy),
    group: {
      id: group.id,
      name: group.name,
      icon: groupIconEntry(group.icon).slug,
      status: group.status,
      eventAt: group.eventAt?.toISOString() ?? null,
      budget: group.budget,
      memberCount: group._count.memberships,
      memberPreview: group.memberships.map((m) => toPerson(m.user)),
    },
    viewerIsMember,
  };
}
