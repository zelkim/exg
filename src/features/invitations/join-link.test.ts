import { beforeEach, describe, expect, it } from "vitest";
import { drawNames } from "@/features/draw/service";
import { createGroup } from "@/features/groups/service";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { resetDatabase } from "@/test/db";
import { createUser, createUsers } from "@/test/factories";
import { inviteSchema } from "./schema";
import { acceptInvitation, getJoinLink, getJoinLinkView, inviteToGroup, joinByLink, removeMember, resetJoinLink } from "./service";

beforeEach(resetDatabase);

async function setup(inviteEmails: string[] = []) {
  const owner = await createUser({ username: "owner", email: "owner@example.com" });
  const created = await createGroup(owner.id, { name: "G", inviteEmails });
  if (!created.ok) throw new Error(created.error.message);
  const groupId = created.data.groupId;
  const link = await getJoinLink(owner.id, { groupId });
  if (!link.ok) throw new Error(link.error.message);
  const token = link.data.url.split("/join/")[1];
  testOutbox.length = 0;
  return { owner, groupId, token, url: link.data.url };
}

describe("getJoinLink and resetJoinLink", () => {
  it("returns the same link until it is reset, and the old one then stops working", async () => {
    const { owner, groupId, url, token } = await setup();
    expect(await getJoinLink(owner.id, { groupId })).toEqual({ ok: true, data: { url } });

    const reset = await resetJoinLink(owner.id, { groupId });
    expect(reset.ok && reset.data.url).not.toBe(url);
    expect(await getJoinLinkView(token, null)).toBeNull();
    const user = await createUser();
    expect(await joinByLink(user.id, { token })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  });

  it("is organizer-only", async () => {
    const { groupId, token } = await setup();
    const member = await createUser();
    await joinByLink(member.id, { token });
    expect(await getJoinLink(member.id, { groupId })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(await resetJoinLink(member.id, { groupId })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    const stranger = await createUser();
    expect(await getJoinLink(stranger.id, { groupId })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  });

  it("is refused after the draw", async () => {
    const { owner, groupId, token } = await setup();
    for (const user of await createUsers(2)) await joinByLink(user.id, { token });
    expect((await drawNames(owner.id, { groupId })).ok).toBe(true);
    expect(await getJoinLink(owner.id, { groupId })).toMatchObject({ ok: false, error: { code: "GROUP_LOCKED" } });
  });
});

describe("joinByLink", () => {
  it("adds the user as a LINK member, sends them nothing, and is idempotent", async () => {
    const { groupId, token } = await setup();
    const user = await createUser();
    expect(await joinByLink(user.id, { token })).toEqual({ ok: true, data: { groupId } });
    expect(await joinByLink(user.id, { token })).toEqual({ ok: true, data: { groupId } });
    const memberships = await db.membership.findMany({ where: { groupId, userId: user.id } });
    expect(memberships).toHaveLength(1);
    expect(memberships[0].joinedVia).toBe("LINK");
    expect(testOutbox).toHaveLength(0);
    expect((await getJoinLinkView(token, user.id))?.viewerIsMember).toBe(true);
  });

  it("is refused once names are drawn", async () => {
    const { owner, groupId, token } = await setup();
    for (const user of await createUsers(2)) await joinByLink(user.id, { token });
    await drawNames(owner.id, { groupId });
    const late = await createUser();
    expect(await joinByLink(late.id, { token })).toMatchObject({ ok: false, error: { code: "GROUP_LOCKED" } });
  });

  it("counts the joiner's pending email invite as accepted", async () => {
    const { groupId, token } = await setup(["invited@example.com"]);
    const invited = await createUser({ email: "Invited@Example.com" });
    await joinByLink(invited.id, { token });
    const invitation = await db.invitation.findFirstOrThrow({ where: { groupId } });
    expect(invitation).toMatchObject({ status: "ACCEPTED", userId: invited.id });
  });

  it("sends the ready emails only for the join that makes the group ready", async () => {
    const { groupId, token } = await setup();
    const [a, b, c] = await createUsers(3);
    await joinByLink(a.id, { token });
    expect(testOutbox).toHaveLength(0);
    await joinByLink(b.id, { token }); // third member: now ready
    expect(testOutbox).toHaveLength(3);
    testOutbox.length = 0;
    await joinByLink(c.id, { token });
    expect(testOutbox).toHaveLength(0);
    expect(await db.emailLog.count({ where: { groupId, type: "GROUP_READY" } })).toBe(3);
  });
});

describe("removeMember", () => {
  it("removes a member and revokes their accepted email invite", async () => {
    const { owner, groupId } = await setup(["a@example.com"]);
    const a = await createUser({ email: "a@example.com" });
    const invitation = await db.invitation.findFirstOrThrow({ where: { groupId } });
    await acceptInvitation(a.id, { token: invitation.token });

    expect((await removeMember(owner.id, { groupId, memberId: a.id })).ok).toBe(true);
    expect(await db.membership.count({ where: { groupId, userId: a.id } })).toBe(0);
    expect((await db.invitation.findUniqueOrThrow({ where: { id: invitation.id } })).status).toBe("REVOKED");
    // The old email link can't bring them back.
    expect(await acceptInvitation(a.id, { token: invitation.token })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  });

  it("is organizer-only, never removes the organizer, and is refused after the draw", async () => {
    const { owner, groupId, token } = await setup();
    const [a, b] = await createUsers(2);
    await joinByLink(a.id, { token });
    await joinByLink(b.id, { token });
    expect(await removeMember(a.id, { groupId, memberId: b.id })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(await removeMember(owner.id, { groupId, memberId: owner.id })).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    const stranger = await createUser();
    expect(await removeMember(owner.id, { groupId, memberId: stranger.id })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    await drawNames(owner.id, { groupId });
    expect(await removeMember(owner.id, { groupId, memberId: a.id })).toMatchObject({ ok: false, error: { code: "GROUP_LOCKED" } });
  });
});

describe("invite cap", () => {
  it("accepts 10 emails in one request and refuses 11", async () => {
    const emails = (n: number) => Array.from({ length: n }, (_, i) => `p${i}@example.com`);
    expect(inviteSchema.safeParse({ groupId: "g", emails: emails(10) }).success).toBe(true);
    const tooMany = inviteSchema.safeParse({ groupId: "g", emails: emails(11) });
    expect(tooMany.success).toBe(false);
    expect(tooMany.error?.issues[0].message).toBe("Invite up to 10 people at a time.");

    const { owner, groupId } = await setup();
    expect(await inviteToGroup(owner.id, { groupId, emails: emails(11) })).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
  });
});
