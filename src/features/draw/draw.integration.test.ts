import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { createUser, createUsers } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { createGroup } from "@/features/groups/service";
import { acceptInvitation, declineInvitation, revokeInvitation } from "@/features/invitations/service";
import { sendNamesDrawnEmails } from "@/features/notifications/service";
import { maybeDraw } from "./service";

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

describe("automatic draw", () => {
  it("accepting the last pending invite draws exactly once and emails every member once", async () => {
    const { invitees, groupId, tokenFor } = await gatheringGroup(2);
    const first = await acceptInvitation(invitees[0].id, { token: tokenFor(invitees[0].id).token });
    expect(first).toEqual({ ok: true, data: { groupId, drawn: false } });
    expect((await db.group.findUniqueOrThrow({ where: { id: groupId } })).status).toBe("GATHERING");

    const last = await acceptInvitation(invitees[1].id, { token: tokenFor(invitees[1].id).token });
    expect(last).toEqual({ ok: true, data: { groupId, drawn: true } });
    await expectDrawnOnce(groupId, 3);

    const drawnEmails = testOutbox.filter((m) => m.subject.startsWith("Names are drawn"));
    expect(drawnEmails).toHaveLength(3);
    expect(await db.emailLog.count({ where: { groupId, type: "NAMES_DRAWN" } })).toBe(3);
    // Idempotent: a second call sends nothing.
    expect(await sendNamesDrawnEmails(groupId)).toBe(0);
    expect(testOutbox.filter((m) => m.subject.startsWith("Names are drawn"))).toHaveLength(3);

    // Accepting again changes nothing.
    expect(await acceptInvitation(invitees[1].id, { token: tokenFor(invitees[1].id).token })).toEqual({
      ok: true,
      data: { groupId, drawn: false },
    });
    expect(await db.assignment.count({ where: { groupId } })).toBe(3);
  });

  it("declining the last pending invite draws for the remaining members", async () => {
    const { invitees, groupId, tokenFor } = await gatheringGroup(3);
    await acceptInvitation(invitees[0].id, { token: tokenFor(invitees[0].id).token });
    await acceptInvitation(invitees[1].id, { token: tokenFor(invitees[1].id).token });
    const result = await declineInvitation(invitees[2].id, { token: tokenFor(invitees[2].id).token });
    expect(result).toEqual({ ok: true, data: { drawn: true } });
    await expectDrawnOnce(groupId, 3);
  });

  it("revoking the last pending invite draws for the remaining members", async () => {
    const { owner, invitees, groupId, tokenFor } = await gatheringGroup(3);
    await acceptInvitation(invitees[0].id, { token: tokenFor(invitees[0].id).token });
    await acceptInvitation(invitees[1].id, { token: tokenFor(invitees[1].id).token });
    const result = await revokeInvitation(owner.id, { invitationId: tokenFor(invitees[2].id).id });
    expect(result).toEqual({ ok: true, data: { drawn: true } });
    await expectDrawnOnce(groupId, 3);
  });

  it("does not draw below 3 members", async () => {
    const { invitees, groupId, tokenFor } = await gatheringGroup(2);
    await acceptInvitation(invitees[0].id, { token: tokenFor(invitees[0].id).token });
    const result = await declineInvitation(invitees[1].id, { token: tokenFor(invitees[1].id).token });
    expect(result).toEqual({ ok: true, data: { drawn: false } });
    expect((await db.group.findUniqueOrThrow({ where: { id: groupId } })).status).toBe("GATHERING");
    expect(await db.assignment.count()).toBe(0);
  });

  it("does not draw while anything is pending", async () => {
    const { invitees, groupId, tokenFor } = await gatheringGroup(4);
    for (const u of invitees.slice(0, 3)) {
      const r = await acceptInvitation(u.id, { token: tokenFor(u.id).token });
      expect(r).toMatchObject({ ok: true, data: { drawn: false } });
    }
    expect(await db.$transaction((tx) => maybeDraw(tx, groupId))).toBe(false);
    expect((await db.group.findUniqueOrThrow({ where: { id: groupId } })).status).toBe("GATHERING");
    expect(await db.assignment.count()).toBe(0);
  });

  it("two simultaneous accepts of the last two invites produce exactly one draw", async () => {
    for (let round = 0; round < 8; round++) {
      await resetDatabase();
      const { invitees, groupId, tokenFor } = await gatheringGroup(2);
      const results = await Promise.all(
        invitees.map((u) => acceptInvitation(u.id, { token: tokenFor(u.id).token })),
      );
      const drawnFlags = results.map((r) => (r.ok ? r.data.drawn : null));
      expect(drawnFlags.toSorted()).toEqual([false, true]);
      await expectDrawnOnce(groupId, 3);
      expect(testOutbox.filter((m) => m.subject.startsWith("Names are drawn"))).toHaveLength(3);
    }
  });

  it("simultaneous accept, decline and revoke on a larger group still draw once", async () => {
    const { owner, invitees, groupId, tokenFor } = await gatheringGroup(6);
    const results = await Promise.all([
      ...invitees.slice(0, 4).map((u) => acceptInvitation(u.id, { token: tokenFor(u.id).token })),
      declineInvitation(invitees[4].id, { token: tokenFor(invitees[4].id).token }),
      revokeInvitation(owner.id, { invitationId: tokenFor(invitees[5].id).id }),
    ]);
    const drawn = results.filter((r) => r.ok && r.data.drawn);
    expect(drawn).toHaveLength(1);
    await expectDrawnOnce(groupId, 5);
  });
});
