import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { createUser, createUsers } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { createGroup } from "@/features/groups/service";
import { acceptInvitation, declineInvitation, inviteToGroup, revokeInvitation } from "@/features/invitations/service";
import { sendGroupReadyEmails, sendNamesDrawnEmails } from "@/features/notifications/service";
import { drawNames, isReadyToDraw, reshuffleNames } from "./service";

beforeEach(resetDatabase);

async function gatheringGroup(inviteCount: number) {
  const owner = await createUser({ username: "owner" });
  const invitees = await createUsers(inviteCount);
  const created = await createGroup(owner.id, { name: "Draw test", inviteEmails: invitees.map((u) => u.email) });
  if (!created.ok) throw new Error(created.error.message);
  const groupId = created.data.groupId;
  const invitations = await db.invitation.findMany({ where: { groupId } });
  const tokenFor = (userId: string) => {
    const email = invitees.find((u) => u.id === userId)!.email.toLowerCase();
    return invitations.find((i) => i.email === email)!;
  };
  testOutbox.length = 0;
  return { owner, invitees, groupId, tokenFor };
}

async function expectDrawnOnce(groupId: string, memberCount: number) {
  const group = await db.group.findUniqueOrThrow({ where: { id: groupId } });
  expect(group.status).toBe("DRAWN");
  expect(group.drawnAt).not.toBeNull();
  const assignments = await db.assignment.findMany({ where: { groupId } });
  expect(assignments).toHaveLength(memberCount);
  const members = await db.membership.findMany({ where: { groupId } });
  const ids = new Set(members.map((m) => m.userId));
  expect(new Set(assignments.map((a) => a.giverId))).toEqual(ids);
  expect(new Set(assignments.map((a) => a.receiverId))).toEqual(ids);
  for (const a of assignments) expect(a.giverId).not.toBe(a.receiverId);
}

const subjects = (prefix: string) => testOutbox.filter((m) => m.subject.startsWith(prefix));
const accept = (u: { id: string }, token: string) => acceptInvitation(u.id, { token });

/** A group with everyone in: owner plus `count` accepted members, outbox cleared. */
async function readyGroup(count = 2) {
  const setup = await gatheringGroup(count);
  for (const u of setup.invitees) await accept(u, setup.tokenFor(u.id).token);
  testOutbox.length = 0;
  return setup;
}

describe("ready to draw", () => {
  it("accepting the last pending invite reports ready once and emails the organizer and members", async () => {
    const { owner, invitees, groupId, tokenFor } = await gatheringGroup(2);
    const first = await accept(invitees[0], tokenFor(invitees[0].id).token);
    expect(first).toEqual({ ok: true, data: { groupId, ready: false } });

    const last = await accept(invitees[1], tokenFor(invitees[1].id).token);
    expect(last).toEqual({ ok: true, data: { groupId, ready: true } });
    // Nothing is drawn until the organizer says so.
    expect((await db.group.findUniqueOrThrow({ where: { id: groupId } })).status).toBe("GATHERING");
    expect(await db.assignment.count()).toBe(0);

    const host = testOutbox.filter((m) => m.subject.endsWith("Time to draw names"));
    expect(host).toHaveLength(1);
    expect(host[0].to).toBe(owner.email);
    expect(subjects("Everyone’s in for").filter((m) => !m.subject.includes("Time to draw"))).toHaveLength(2);
    expect(await sendGroupReadyEmails(groupId)).toBe(0);
    expect(testOutbox).toHaveLength(3);

    // Accepting again changes nothing.
    expect(await accept(invitees[1], tokenFor(invitees[1].id).token)).toEqual({ ok: true, data: { groupId, ready: false } });
  });

  it("declining or revoking the last pending invite leaves the group ready", async () => {
    const { owner, invitees, groupId, tokenFor } = await gatheringGroup(4);
    await accept(invitees[0], tokenFor(invitees[0].id).token);
    await accept(invitees[1], tokenFor(invitees[1].id).token);
    expect(await declineInvitation(invitees[2].id, { token: tokenFor(invitees[2].id).token })).toEqual({
      ok: true,
      data: { ready: false },
    });
    expect(await revokeInvitation(owner.id, { invitationId: tokenFor(invitees[3].id).id })).toEqual({
      ok: true,
      data: { ready: true },
    });
    expect(await db.emailLog.count({ where: { groupId, type: "GROUP_READY" } })).toBe(3);
  });

  it("is not ready below 3 members or while anything is pending", async () => {
    const small = await gatheringGroup(2);
    await accept(small.invitees[0], small.tokenFor(small.invitees[0].id).token);
    const declined = await declineInvitation(small.invitees[1].id, { token: small.tokenFor(small.invitees[1].id).token });
    expect(declined).toEqual({ ok: true, data: { ready: false } });
    expect(await sendGroupReadyEmails(small.groupId)).toBe(0);

    await resetDatabase();
    const big = await gatheringGroup(4);
    for (const u of big.invitees.slice(0, 3)) {
      expect(await accept(u, big.tokenFor(u.id).token)).toMatchObject({ ok: true, data: { ready: false } });
    }
    expect(await db.$transaction((tx) => isReadyToDraw(tx, big.groupId))).toBe(false);
    expect(testOutbox).toHaveLength(0);
  });

  it("new invites make ready news again once they are answered", async () => {
    const { owner, groupId } = await readyGroup(2);
    await sendGroupReadyEmails(groupId);
    const late = await createUser();
    await inviteToGroup(owner.id, { groupId, emails: [late.email] });
    expect(await db.emailLog.count({ where: { groupId, type: "GROUP_READY" } })).toBe(0);
    const invitation = await db.invitation.findFirstOrThrow({ where: { groupId, email: late.email.toLowerCase() } });
    testOutbox.length = 0;
    expect(await accept(late, invitation.token)).toEqual({ ok: true, data: { groupId, ready: true } });
    expect(subjects("Everyone’s in")).toHaveLength(4);
  });

  it("two simultaneous accepts of the last two invites report ready exactly once", async () => {
    for (let round = 0; round < 8; round++) {
      await resetDatabase();
      const { invitees, groupId, tokenFor } = await gatheringGroup(2);
      const results = await Promise.all(invitees.map((u) => accept(u, tokenFor(u.id).token)));
      expect(results.map((r) => (r.ok ? r.data.ready : null)).toSorted()).toEqual([false, true]);
      expect(subjects("Everyone’s in")).toHaveLength(3);
      expect((await db.group.findUniqueOrThrow({ where: { id: groupId } })).status).toBe("GATHERING");
    }
  });

  it("simultaneous accept, decline and revoke on a larger group report ready once", async () => {
    const { owner, invitees, tokenFor } = await gatheringGroup(6);
    const results = await Promise.all([
      ...invitees.slice(0, 4).map((u) => accept(u, tokenFor(u.id).token)),
      declineInvitation(invitees[4].id, { token: tokenFor(invitees[4].id).token }),
      revokeInvitation(owner.id, { invitationId: tokenFor(invitees[5].id).id }),
    ]);
    expect(results.filter((r) => r.ok && r.data.ready)).toHaveLength(1);
  });
});

describe("drawNames", () => {
  it("draws once for the organizer and emails every member", async () => {
    const { owner, groupId } = await readyGroup(2);
    expect(await drawNames(owner.id, { groupId })).toEqual({ ok: true, data: undefined });
    await expectDrawnOnce(groupId, 3);
    expect(subjects("Names are drawn")).toHaveLength(3);
    expect(await sendNamesDrawnEmails(groupId)).toBe(0);
    expect(await drawNames(owner.id, { groupId })).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    expect(await db.assignment.count({ where: { groupId } })).toBe(3);
  });

  it("is organizer-only", async () => {
    const { invitees, groupId } = await readyGroup(2);
    expect(await drawNames(invitees[0].id, { groupId })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    const stranger = await createUser();
    expect(await drawNames(stranger.id, { groupId })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await db.assignment.count()).toBe(0);
  });

  it("refuses while anyone is pending or below 3 members", async () => {
    const { owner, invitees, groupId, tokenFor } = await gatheringGroup(2);
    await accept(invitees[0], tokenFor(invitees[0].id).token);
    const pending = await drawNames(owner.id, { groupId });
    expect(pending).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    expect(!pending.ok && pending.error.message).toContain("waiting on 1 person");
    await declineInvitation(invitees[1].id, { token: tokenFor(invitees[1].id).token });
    const small = await drawNames(owner.id, { groupId });
    expect(!small.ok && small.error.message).toContain("at least 3");
    expect(await db.assignment.count()).toBe(0);
  });

  it("a double press draws exactly once", async () => {
    const { owner, groupId } = await readyGroup(3);
    const results = await Promise.all([drawNames(owner.id, { groupId }), drawNames(owner.id, { groupId })]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    await expectDrawnOnce(groupId, 4);
    expect(subjects("Names are drawn")).toHaveLength(4);
  });
});

describe("reshuffleNames", () => {
  it("gives everyone someone new, resets every reveal and emails everyone again", async () => {
    const { owner, invitees, groupId } = await readyGroup(4);
    await drawNames(owner.id, { groupId });
    const before = await db.assignment.findMany({ where: { groupId } });
    await db.membership.updateMany({ where: { groupId }, data: { revealSeenAt: new Date() } });
    testOutbox.length = 0;

    expect(await reshuffleNames(owner.id, { groupId })).toEqual({ ok: true, data: undefined });
    await expectDrawnOnce(groupId, 5);
    const after = await db.assignment.findMany({ where: { groupId } });
    const old = new Map(before.map((a) => [a.giverId, a.receiverId]));
    for (const a of after) expect(old.get(a.giverId)).not.toBe(a.receiverId);
    expect(await db.membership.count({ where: { groupId, revealSeenAt: { not: null } } })).toBe(0);
    expect(subjects("Names were redrawn in")).toHaveLength(5);

    expect(await reshuffleNames(invitees[0].id, { groupId })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
  });

  it("refuses before the draw", async () => {
    const { owner, groupId } = await readyGroup(2);
    expect(await reshuffleNames(owner.id, { groupId })).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
  });
});
