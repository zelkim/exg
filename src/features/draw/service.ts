import { randomInt } from "node:crypto";
import { MIN_MEMBERS } from "@/features/groups/contract";
import type { Tx } from "@/lib/db";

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
 * accept, decline, revoke) calls this FIRST, before touching invitations.
 * Transactions on the same group therefore run one after another, and under
 * READ COMMITTED each statement after the lock sees everything the previous
 * holder committed. That is what makes "two people accept the last two
 * invites at the same moment" produce exactly one draw: the second one waits,
 * then sees zero pending and draws; the first saw one pending and did not.
 */
export async function lockGroup(tx: Tx, groupId: string): Promise<LockedGroup | null> {
  const rows = await tx.$queryRaw<LockedGroup[]>`
    SELECT id, status::text AS status, "ownerId" FROM "Group" WHERE id = ${groupId} FOR UPDATE`;
  return rows[0] ?? null;
}

/**
 * Draws names if the group is ready: still GATHERING, nobody pending, and at
 * least MIN_MEMBERS members. Must run inside the transaction of the event that
 * may have made it ready. Returns true when names were drawn by this call.
 */
export async function maybeDraw(tx: Tx, groupId: string): Promise<boolean> {
  const group = await lockGroup(tx, groupId); // re-entrant: no-op wait if this tx already holds it
  if (!group || group.status !== "GATHERING") return false;

  const pending = await tx.invitation.count({ where: { groupId, status: "PENDING" } });
  if (pending > 0) return false;

  const members = await tx.membership.findMany({
    where: { groupId },
    select: { userId: true },
    orderBy: { joinedAt: "asc" },
  });
  if (members.length < MIN_MEMBERS) return false;

  const pairs = assignSecretSantas(members.map((m) => m.userId));
  await tx.assignment.createMany({ data: pairs.map((p) => ({ groupId, ...p })) });
  await tx.group.update({ where: { id: groupId }, data: { status: "DRAWN", drawnAt: new Date() } });
  return true;
}
