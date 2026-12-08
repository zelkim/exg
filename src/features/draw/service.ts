import { randomInt } from "node:crypto";
import { z } from "zod";
import { MIN_MEMBERS } from "@/features/groups/contract";
import { sendNamesDrawnEmails } from "@/features/notifications/service";
import type { ActionResult } from "@/features/shared/result";
import { afterResponse } from "@/lib/after-response";
import type { Tx } from "@/lib/db";
import { inTransaction, refuse } from "@/lib/transaction";
import { validationFailure } from "@/lib/validation";

/**
 * Sattolo's algorithm: a uniformly random permutation of 0..n-1 that is a
 * single n-cycle, so no index maps to itself. Uses crypto.randomInt so the
 * draw cannot be predicted from Math.random state.
 */
export function sattoloCycle(n: number): number[] {
  const perm = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(0, i); // 0 <= j < i (strictly less than i is what makes it one cycle)
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  return perm;
}

export type Pair = { giverId: string; receiverId: string };

/** Each member gives to exactly one other member, in one closed loop. */
export function assignSecretSantas(memberIds: string[]): Pair[] {
  if (memberIds.length < MIN_MEMBERS) throw new Error(`A draw needs at least ${MIN_MEMBERS} members`);
  if (new Set(memberIds).size !== memberIds.length) throw new Error("Member ids must be unique");
  const perm = sattoloCycle(memberIds.length);
  return memberIds.map((giverId, i) => ({ giverId, receiverId: memberIds[perm[i]] }));
}

export type LockedGroup = { id: string; status: "GATHERING" | "DRAWN"; ownerId: string };

/**
 * Takes a row lock on the group for the rest of the transaction.
 *
 * Every event that can change who is pending or who is a member (invite,
 * accept, decline, revoke), and the draw and reshuffle themselves, call this
 * FIRST. Transactions on the same group therefore run one after another, and
 * under READ COMMITTED each statement after the lock sees everything the
 * previous holder committed. That is what makes "two people accept the last
 * two invites at the same moment" report ready exactly once, and a double
 * press of Draw names draw exactly once.
 */
export async function lockGroup(tx: Tx, groupId: string): Promise<LockedGroup | null> {
  const rows = await tx.$queryRaw<LockedGroup[]>`
    SELECT id, status::text AS status, "ownerId" FROM "Group" WHERE id = ${groupId} FOR UPDATE`;
  return rows[0] ?? null;
}

/**
 * True when the group is ready for its organizer to draw names: still
 * GATHERING, nobody pending, and at least MIN_MEMBERS members. Call it inside
 * the transaction of an event that may have made it ready; it takes the lock.
 */
export async function isReadyToDraw(tx: Tx, groupId: string): Promise<boolean> {
  const group = await lockGroup(tx, groupId); // re-entrant: no-op wait if this tx already holds it
  if (!group || group.status !== "GATHERING") return false;
  const pending = await tx.invitation.count({ where: { groupId, status: "PENDING" } });
  if (pending > 0) return false;
  const members = await tx.membership.count({ where: { groupId } });
  return members >= MIN_MEMBERS;
}

/**
 * A new draw for a group that already has one. Nobody keeps the person they
 * had when that is possible (it always is for 3 or more, but it is found by
 * retrying a random draw, so after many unlucky tries it settles for any
 * draw that differs from the last one).
 */
export function reshuffleSecretSantas(memberIds: string[], previous: Pair[]): Pair[] {
  const before = new Map(previous.map((p) => [p.giverId, p.receiverId]));
  let fallback: Pair[] | null = null;
  for (let attempt = 0; attempt < 200; attempt++) {
    const pairs = assignSecretSantas(memberIds);
    const kept = pairs.filter((p) => before.get(p.giverId) === p.receiverId).length;
    if (kept === 0) return pairs;
    if (!fallback && kept < pairs.length) fallback = pairs;
  }
  return fallback ?? assignSecretSantas(memberIds);
}

const groupIdSchema = z.object({ groupId: z.string().min(1).max(64) });

/** Locks the group and checks the caller organizes it (refuses NOT_FOUND for non-members, FORBIDDEN for members). */
export async function lockOwnGroup(tx: Tx, groupId: string, userId: string, action: string) {
  const group = await lockGroup(tx, groupId);
  const membership = group && (await tx.membership.findUnique({ where: { groupId_userId: { groupId, userId } } }));
  if (!group || !membership) return refuse("NOT_FOUND", "That group does not exist.");
  if (group.ownerId !== userId) return refuse("FORBIDDEN", `Only the organizer can ${action}.`);
  return group;
}

async function emailAfterDraw(groupId: string, options: { reshuffled: boolean }) {
  await afterResponse(async () => {
    try {
      await sendNamesDrawnEmails(groupId, options);
    } catch (error) {
      console.error(`[draw] names-drawn emails for group ${groupId} failed`, error);
    }
  });
}

/**
 * Organizer only. Draws names once everyone invited has answered and there
 * are at least MIN_MEMBERS members, then emails every member.
 */
export async function drawNames(userId: string, input: unknown): Promise<ActionResult> {
  const parsed = groupIdSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { groupId } = parsed.data;

  const result = await inTransaction(async (tx) => {
    const group = await lockOwnGroup(tx, groupId, userId, "draw names");
    if (group.status !== "GATHERING") return refuse("CONFLICT", "Names are already drawn.");
    const pending = await tx.invitation.count({ where: { groupId, status: "PENDING" } });
    if (pending > 0) {
      return refuse(
        "CONFLICT",
        `Still waiting on ${pending === 1 ? "1 person" : `${pending} people`}. Revoke their invite to draw without them.`,
      );
    }
    const members = await tx.membership.findMany({ where: { groupId }, select: { userId: true }, orderBy: { joinedAt: "asc" } });
    if (members.length < MIN_MEMBERS) return refuse("CONFLICT", `A draw needs at least ${MIN_MEMBERS} people.`);

    const pairs = assignSecretSantas(members.map((m) => m.userId));
    await tx.assignment.createMany({ data: pairs.map((p) => ({ groupId, ...p })) });
    await tx.group.update({ where: { id: groupId }, data: { status: "DRAWN", drawnAt: new Date() } });
  });
  if (result.ok) await emailAfterDraw(groupId, { reshuffled: false });
  return result;
}

/**
 * Organizer only, after the draw. Draws again so everyone gets someone new,
 * puts every reveal back to unseen, and emails every member.
 */
export async function reshuffleNames(userId: string, input: unknown): Promise<ActionResult> {
  const parsed = groupIdSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { groupId } = parsed.data;

  const result = await inTransaction(async (tx) => {
    const group = await lockOwnGroup(tx, groupId, userId, "reshuffle names");
    if (group.status !== "DRAWN") return refuse("CONFLICT", "Names haven’t been drawn yet.");
    const previous = await tx.assignment.findMany({ where: { groupId }, select: { giverId: true, receiverId: true } });
    const members = await tx.membership.findMany({ where: { groupId }, select: { userId: true }, orderBy: { joinedAt: "asc" } });

    const pairs = reshuffleSecretSantas(
      members.map((m) => m.userId),
      previous,
    );
    await tx.assignment.deleteMany({ where: { groupId } });
    await tx.assignment.createMany({ data: pairs.map((p) => ({ groupId, ...p })) });
    await tx.group.update({ where: { id: groupId }, data: { drawnAt: new Date() } });
    await tx.membership.updateMany({ where: { groupId }, data: { revealSeenAt: null } });
    // New givers: everyone hears about the new draw, and earlier wishlist nudges no longer count against anyone.
    await tx.emailLog.deleteMany({ where: { groupId, type: { in: ["NAMES_DRAWN", "WISHLIST_NUDGE"] } } });
    // A presentation walks the old loop; the organizer starts a fresh one for the new draw.
    await tx.presentation.deleteMany({ where: { groupId } });
  });
  if (result.ok) await emailAfterDraw(groupId, { reshuffled: true });
  return result;
}
