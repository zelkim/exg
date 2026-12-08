import { beforeEach, describe, expect, it } from "vitest";
import { drawNames } from "@/features/draw/service";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { createUser, createUsers } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { createGroup } from "@/features/groups/service";
import {
  RESEND_INTERVAL_MS,
  acceptInvitation,
  declineInvitation,
  getInvitationByToken,
  inviteToGroup,
  resendInvitation,
  revokeInvitation,
} from "./service";

beforeEach(resetDatabase);

async function setup(inviteEmails: string[] = ["a@example.com", "b@example.com"]) {
  const owner = await createUser({ username: "owner", email: "owner@example.com" });
  const created = await createGroup(owner.id, { name: "G", inviteEmails });
  if (!created.ok) throw new Error(created.error.message);
  const groupId = created.data.groupId;
  const invitations = await db.invitation.findMany({ where: { groupId }, orderBy: { email: "asc" } });
  testOutbox.length = 0;
  return { owner, groupId, invitations };
}

describe("inviteToGroup", () => {
  it("invites new addresses and reports skip reasons", async () => {
    const { owner, groupId } = await setup(["pending@example.com"]);
    const member = await createUser({ email: "member@example.com" });
    const memberInvite = await inviteToGroup(owner.id, { groupId, emails: ["member@example.com"] });
    expect(memberInvite.ok).toBe(true);
    const token = (await db.invitation.findFirstOrThrow({ where: { email: "member@example.com" } })).token;
    await acceptInvitation(member.id, { token });
    testOutbox.length = 0;

    const result = await inviteToGroup(owner.id, {
      groupId,
      emails: ["New@Example.com", "new@example.com", "pending@example.com", "MEMBER@example.com", "owner@example.com", "garbage"],
    });
    expect(result).toEqual({
      ok: true,
      data: {
        invited: ["new@example.com"],
        skipped: expect.arrayContaining([
          { email: "new@example.com", reason: "ALREADY_INVITED" },
          { email: "pending@example.com", reason: "ALREADY_INVITED" },
          { email: "member@example.com", reason: "ALREADY_MEMBER" },
          { email: "owner@example.com", reason: "SELF" },
          { email: "garbage", reason: "INVALID" },
        ]),
      },
    });
    if (result.ok) expect(result.data.skipped).toHaveLength(5);
    expect(testOutbox.map((m) => m.to)).toEqual(["new@example.com"]);
  });

  it("re-opens a declined invitation with a new token", async () => {
    const { owner, groupId, invitations } = await setup(["a@example.com", "b@example.com"]);
    const a = await createUser();
    const oldToken = invitations[0].token;
    await declineInvitation(a.id, { token: oldToken });
    const result = await inviteToGroup(owner.id, { groupId, emails: ["a@example.com"] });
    expect(result).toMatchObject({ ok: true, data: { invited: ["a@example.com"] } });
    const row = await db.invitation.findUniqueOrThrow({ where: { id: invitations[0].id } });
    expect(row.status).toBe("PENDING");
    expect(row.token).not.toBe(oldToken);
  });

  it("is organizer-only and rejects drawn groups", async () => {
    const { owner, groupId, invitations } = await setup();
    const [a, b] = await createUsers(2);
    expect(await inviteToGroup(a.id, { groupId, emails: ["x@example.com"] })).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    await acceptInvitation(a.id, { token: invitations[0].token });
    expect(await inviteToGroup(a.id, { groupId, emails: ["x@example.com"] })).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    await acceptInvitation(b.id, { token: invitations[1].token });
    await drawNames(owner.id, { groupId });
    expect(await inviteToGroup(owner.id, { groupId, emails: ["x@example.com"] })).toMatchObject({
      ok: false,
      error: { code: "GROUP_LOCKED" },
    });
  });

  it("validates input", async () => {
    const { owner, groupId } = await setup();
    expect(await inviteToGroup(owner.id, { groupId, emails: [] })).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await inviteToGroup(owner.id, { groupId })).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
  });
});

describe("resendInvitation", () => {
  it("re-sends at most once a minute", async () => {
    const { owner, invitations } = await setup();
    const id = invitations[0].id;
    const t0 = invitations[0].lastSentAt.getTime();
    expect(await resendInvitation(owner.id, { invitationId: id }, new Date(t0 + 1000))).toMatchObject({
      ok: false,
      error: { code: "RATE_LIMITED" },
    });
    expect(await resendInvitation(owner.id, { invitationId: id }, new Date(t0 + RESEND_INTERVAL_MS + 1))).toEqual({
      ok: true,
      data: undefined,
    });
    expect(testOutbox).toHaveLength(1);
    expect(testOutbox[0].to).toBe(invitations[0].email);
    expect(await resendInvitation(owner.id, { invitationId: id }, new Date(t0 + RESEND_INTERVAL_MS + 2000))).toMatchObject({
      ok: false,
      error: { code: "RATE_LIMITED" },
    });
  });

  it("is organizer-only", async () => {
    const { invitations } = await setup();
    const stranger = await createUser();
    expect(await resendInvitation(stranger.id, { invitationId: invitations[0].id }, new Date(Date.now() + 120_000))).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
  });
});

describe("acceptInvitation", () => {
  it("lets whoever holds the token join, even with a different email", async () => {
    const { groupId, invitations } = await setup();
    const someone = await createUser({ email: "totally.different@example.com" });
    const result = await acceptInvitation(someone.id, { token: invitations[0].token });
    expect(result).toEqual({ ok: true, data: { groupId, ready: false } });
    const invite = await db.invitation.findUniqueOrThrow({ where: { id: invitations[0].id } });
    expect(invite).toMatchObject({ status: "ACCEPTED", userId: someone.id });
    expect(await db.membership.count({ where: { groupId, userId: someone.id } })).toBe(1);
  });

  it("is idempotent for the same person and refuses a second person", async () => {
    const { groupId, invitations } = await setup();
    const [a, b] = await createUsers(2);
    await acceptInvitation(a.id, { token: invitations[0].token });
    expect(await acceptInvitation(a.id, { token: invitations[0].token })).toEqual({ ok: true, data: { groupId, ready: false } });
    expect(await acceptInvitation(b.id, { token: invitations[0].token })).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
  });

  it("rejects unknown and revoked tokens", async () => {
    const { owner, invitations } = await setup();
    const a = await createUser();
    expect(await acceptInvitation(a.id, { token: "nope" })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    await revokeInvitation(owner.id, { invitationId: invitations[0].id });
    expect(await acceptInvitation(a.id, { token: invitations[0].token })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  });
});

describe("declineInvitation / revokeInvitation", () => {
  it("decline marks it declined", async () => {
    const { invitations } = await setup();
    const a = await createUser();
    expect(await declineInvitation(a.id, { token: invitations[0].token })).toEqual({ ok: true, data: { ready: false } });
    expect((await db.invitation.findUniqueOrThrow({ where: { id: invitations[0].id } })).status).toBe("DECLINED");
  });

  it("revoke is organizer-only", async () => {
    const { invitations } = await setup();
    const a = await createUser();
    expect(await revokeInvitation(a.id, { invitationId: invitations[0].id })).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
  });
});

describe("getInvitationByToken", () => {
  it("works signed out and reports membership when signed in", async () => {
    const { owner, groupId, invitations } = await setup();
    const view = await getInvitationByToken(invitations[0].token, null);
    expect(view).toEqual({
      token: invitations[0].token,
      status: "PENDING",
      email: "a@example.com",
      invitedBy: { id: owner.id, username: "owner", avatarUrl: null },
      group: {
        id: groupId,
        name: "G",
        icon: "mystery-gift",
        status: "GATHERING",
        eventAt: null,
        budget: null,
        memberCount: 1,
        memberPreview: [{ id: owner.id, username: "owner", avatarUrl: null }],
      },
      viewerIsMember: false,
    });
    expect((await getInvitationByToken(invitations[0].token, owner.id))?.viewerIsMember).toBe(true);
    expect(await getInvitationByToken("missing", null)).toBeNull();
  });
});
