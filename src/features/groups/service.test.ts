import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { createUser, createUsers } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { drawNames } from "@/features/draw/service";
import { acceptInvitation } from "@/features/invitations/service";
import { DEFAULT_GROUP_ICON } from "@/illustrations/groups/manifest";
import { createGroup, deleteGroup, getGroupView, getHome, markRevealSeen, updateGroup } from "./service";

beforeEach(resetDatabase);

const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

/** A drawn group: the organizer plus n - 1 members who all accepted. */
async function groupWithMembers(n: number) {
  const [owner, ...others] = await createUsers(n);
  const created = await createGroup(owner.id, { name: "Barkada", inviteEmails: others.map((u) => u.email) });
  if (!created.ok) throw new Error(created.error.message);
  const groupId = created.data.groupId;
  const invites = await db.invitation.findMany({ where: { groupId } });
  for (const u of others) {
    const invite = invites.find((i) => i.email === u.email.toLowerCase())!;
    const r = await acceptInvitation(u.id, { token: invite.token });
    if (!r.ok) throw new Error(r.error.message);
  }
  // The organizer draws as soon as everyone is in.
  const drawn = await drawNames(owner.id, { groupId });
  if (!drawn.ok) throw new Error(drawn.error.message);
  return { owner, others, groupId };
}

describe("createGroup", () => {
  it("makes the creator the organizer and a member, and emails invitees", async () => {
    const owner = await createUser({ username: "sean" });
    const result = await createGroup(owner.id, {
      name: "  Office party ",
      eventAt: future(20),
      budget: 500,
      inviteEmails: ["Bea@Example.com", "migo@example.com", "bea@example.com"],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const group = await db.group.findUniqueOrThrow({
      where: { id: result.data.groupId },
      include: { memberships: true, invitations: true },
    });
    expect(group).toMatchObject({ name: "Office party", budget: 500, ownerId: owner.id, status: "GATHERING" });
    expect(group.memberships).toEqual([expect.objectContaining({ userId: owner.id, role: "OWNER" })]);
    expect(group.invitations.map((i) => i.email).sort()).toEqual(["bea@example.com", "migo@example.com"]);
    expect(testOutbox.map((m) => m.to).sort()).toEqual(["bea@example.com", "migo@example.com"]);
    expect(testOutbox[0].text).toContain("/invite/");
    expect(testOutbox[0].subject).toContain("sean");
  });

  it("validates name, budget, date and emails", async () => {
    const owner = await createUser();
    expect(await createGroup(owner.id, { name: " ", inviteEmails: [] })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { name: expect.any(String) } },
    });
    expect(await createGroup(owner.id, { name: "x".repeat(61), inviteEmails: [] })).toMatchObject({ ok: false });
    expect(await createGroup(owner.id, { name: "ok", budget: -5, inviteEmails: [] })).toMatchObject({
      ok: false,
      error: { fieldErrors: { budget: expect.any(String) } },
    });
    expect(await createGroup(owner.id, { name: "ok", eventAt: "not a date", inviteEmails: [] })).toMatchObject({
      ok: false,
      error: { fieldErrors: { eventAt: expect.any(String) } },
    });
    expect(await createGroup(owner.id, { name: "ok", inviteEmails: ["nope"] })).toMatchObject({
      ok: false,
      error: { fieldErrors: { inviteEmails: expect.stringContaining("nope") } },
    });
    expect(
      await createGroup(owner.id, { name: "ok", inviteEmails: Array.from({ length: 31 }, (_, i) => `p${i}@x.com`) }),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await db.group.count()).toBe(0);
  });

  it("skips your own email silently", async () => {
    const owner = await createUser({ email: "me@example.com" });
    const result = await createGroup(owner.id, { name: "Solo", inviteEmails: ["ME@example.com"] });
    expect(result.ok).toBe(true);
    expect(await db.invitation.count()).toBe(0);
  });
});

describe("group icons", () => {
  it("stores a picked icon, shows the default when none is picked, and rejects unknown icons", async () => {
    const owner = await createUser();
    const picked = await createGroup(owner.id, { name: "Sales", icon: "sales", inviteEmails: [] });
    const plain = await createGroup(owner.id, { name: "Plain", inviteEmails: [] });
    if (!picked.ok || !plain.ok) throw new Error();
    expect((await getGroupView(owner.id, picked.data.groupId))?.icon).toBe("sales");
    expect((await getGroupView(owner.id, plain.data.groupId))?.icon).toBe(DEFAULT_GROUP_ICON);
    expect((await db.group.findUniqueOrThrow({ where: { id: plain.data.groupId } })).icon).toBeNull();

    expect(await createGroup(owner.id, { name: "Bad", icon: "../etc/passwd", inviteEmails: [] })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { icon: expect.any(String) } },
    });
  });

  it("lets the organizer change the icon or go back to the default", async () => {
    const owner = await createUser();
    const created = await createGroup(owner.id, { name: "Office", inviteEmails: [] });
    if (!created.ok) throw new Error();
    const { groupId } = created.data;

    expect((await updateGroup(owner.id, { groupId, icon: "it" })).ok).toBe(true);
    expect((await getHome(owner.id)).groups[0].icon).toBe("it");
    // Leaving icon out keeps it.
    expect((await updateGroup(owner.id, { groupId, name: "IT" })).ok).toBe(true);
    expect((await getGroupView(owner.id, groupId))?.icon).toBe("it");
    // Picking the default stores nothing.
    expect((await updateGroup(owner.id, { groupId, icon: DEFAULT_GROUP_ICON })).ok).toBe(true);
    expect((await db.group.findUniqueOrThrow({ where: { id: groupId } })).icon).toBeNull();
  });

  it("falls back to the default for an icon that no longer exists", async () => {
    const owner = await createUser();
    const created = await createGroup(owner.id, { name: "Old", inviteEmails: [] });
    if (!created.ok) throw new Error();
    await db.group.update({ where: { id: created.data.groupId }, data: { icon: "retired-icon" } });
    expect((await getGroupView(owner.id, created.data.groupId))?.icon).toBe(DEFAULT_GROUP_ICON);
  });

  it("shows the group's icon on invitations", async () => {
    const host = await createUser();
    const me = await createUser({ email: "me@example.com" });
    const created = await createGroup(host.id, { name: "Choir", icon: "church-groups", inviteEmails: ["me@example.com"] });
    if (!created.ok) throw new Error();
    expect((await getHome(me.id)).invitations[0].groupIcon).toBe("church-groups");
  });
});

describe("updateGroup / deleteGroup", () => {
  it("only lets the organizer edit", async () => {
    const { owner, others, groupId } = await groupWithMembers(3);
    expect(await updateGroup(others[0].id, { groupId, name: "Hacked" })).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    expect(await updateGroup(owner.id, { groupId, name: "Renamed", budget: null, eventAt: future(3) })).toEqual({
      ok: true,
      data: undefined,
    });
    const group = await db.group.findUniqueOrThrow({ where: { id: groupId } });
    expect(group).toMatchObject({ name: "Renamed", budget: null, status: "DRAWN" });
  });

  it("returns NOT_FOUND for a group you cannot see", async () => {
    const stranger = await createUser();
    expect(await updateGroup(stranger.id, { groupId: "missing", name: "x" })).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("only lets the organizer delete, and deletes everything", async () => {
    const { owner, others, groupId } = await groupWithMembers(3);
    expect(await deleteGroup(others[0].id, { groupId })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect((await deleteGroup(owner.id, { groupId })).ok).toBe(true);
    expect(await db.group.count()).toBe(0);
    expect(await db.assignment.count()).toBe(0);
    expect(await db.membership.count()).toBe(0);
  });
});

describe("getGroupView", () => {
  it("is null for non-members", async () => {
    const { groupId } = await groupWithMembers(3);
    const stranger = await createUser();
    expect(await getGroupView(stranger.id, groupId)).toBeNull();
    expect(await getGroupView(stranger.id, "missing")).toBeNull();
  });

  it("shows members and pending invites while gathering", async () => {
    const owner = await createUser({ username: "owner" });
    const bea = await createUser({ username: "bea", email: "bea@example.com" });
    const created = await createGroup(owner.id, { name: "G", inviteEmails: ["bea@example.com", "ghost@example.com"] });
    if (!created.ok) throw new Error();
    const view = await getGroupView(owner.id, created.data.groupId);
    expect(view).toMatchObject({
      status: "GATHERING",
      isOwner: true,
      myWishlistCount: 0,
      members: [{ id: owner.id, username: "owner", isOwner: true, isYou: true, avatarUrl: null }],
    });
    if (view?.status !== "GATHERING") throw new Error();
    const pending = view.pending.toSorted((a, b) => a.email.localeCompare(b.email));
    expect(pending).toEqual([
      { id: expect.any(String), email: "bea@example.com", person: { id: bea.id, username: "bea", avatarUrl: null }, lastSentAt: expect.any(String) },
      { id: expect.any(String), email: "ghost@example.com", person: null, lastSentAt: expect.any(String) },
    ]);
  });

  it("after the draw shows only the viewer's own recipient and their wishlist", async () => {
    const { owner, others, groupId } = await groupWithMembers(5);
    const everyone = [owner, ...others];
    const assignments = await db.assignment.findMany({ where: { groupId } });
    for (const viewer of everyone) {
      const view = await getGroupView(viewer.id, groupId);
      if (view?.status !== "DRAWN") throw new Error("expected DRAWN");
      const mine = assignments.find((a) => a.giverId === viewer.id)!;
      expect(view.recipient.id).toBe(mine.receiverId);
      expect(view.revealSeen).toBe(false);
      expect(view.members).toHaveLength(5);
      // Nothing in the payload names who drew the viewer, or anyone else's pairing.
      const giverOfViewer = assignments.find((a) => a.receiverId === viewer.id)!.giverId;
      const json = JSON.stringify(view);
      expect(json).not.toContain('"giverId"');
      expect(json).not.toContain('"receiverId"');
      expect(Object.keys(view)).not.toContain("assignments");
      if (giverOfViewer !== mine.receiverId) {
        // The giver appears only as a plain member entry, never singled out.
        expect(view.recipient.id).not.toBe(giverOfViewer);
      }
    }
  });

  it("returns the recipient's wishlist in their order", async () => {
    const { owner, groupId } = await groupWithMembers(3);
    const assignment = await db.assignment.findFirstOrThrow({ where: { groupId, giverId: owner.id } });
    await db.wishlistItem.createMany({
      data: [
        { userId: assignment.receiverId, title: "Second", source: "MANUAL", position: 1, price: "1299.50" },
        { userId: assignment.receiverId, title: "First", source: "MANUAL", position: 0 },
      ],
    });
    const view = await getGroupView(owner.id, groupId);
    if (view?.status !== "DRAWN") throw new Error();
    expect(view.recipientWishlist.map((i) => i.title)).toEqual(["First", "Second"]);
    expect(view.recipientWishlist[1].price).toBe(1299.5);
  });

  it("markRevealSeen flips revealSeen for the viewer only", async () => {
    const { owner, others, groupId } = await groupWithMembers(3);
    expect((await markRevealSeen(owner.id, { groupId })).ok).toBe(true);
    const mine = await getGroupView(owner.id, groupId);
    const theirs = await getGroupView(others[0].id, groupId);
    expect(mine?.status === "DRAWN" && mine.revealSeen).toBe(true);
    expect(theirs?.status === "DRAWN" && theirs.revealSeen).toBe(false);
    const stranger = await createUser();
    expect(await markRevealSeen(stranger.id, { groupId })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  });
});

describe("getHome", () => {
  it("lists your groups and invitations addressed to your email", async () => {
    const me = await createUser({ username: "me", email: "me@example.com" });
    const { groupId: drawnId } = await groupWithMembers(3);
    // Put me in a gathering group of my own.
    const mine = await createGroup(me.id, { name: "Mine", budget: 300, inviteEmails: ["x@example.com"] });
    if (!mine.ok) throw new Error();
    // Someone else invites me.
    const other = await createUser({ username: "host" });
    const theirs = await createGroup(other.id, { name: "Theirs", inviteEmails: ["ME@example.com"] });
    if (!theirs.ok) throw new Error();

    const home = await getHome(me.id);
    expect(home.groups).toEqual([
      expect.objectContaining({
        id: mine.data.groupId,
        name: "Mine",
        status: "GATHERING",
        budget: 300,
        memberCount: 1,
        pendingCount: 1,
        isOwner: true,
        hasUnseenReveal: false,
        memberPreview: [{ id: me.id, username: "me", avatarUrl: null }],
      }),
    ]);
    expect(home.invitations).toEqual([
      expect.objectContaining({
        groupId: theirs.data.groupId,
        groupName: "Theirs",
        invitedBy: { id: other.id, username: "host", avatarUrl: null },
        memberCount: 1,
        token: expect.any(String),
      }),
    ]);
    expect(home.groups.map((g) => g.id)).not.toContain(drawnId);
  });

  it("flags unseen reveals", async () => {
    const { owner, groupId } = await groupWithMembers(3);
    let home = await getHome(owner.id);
    expect(home.groups[0]).toMatchObject({ id: groupId, status: "DRAWN", hasUnseenReveal: true, memberCount: 3, pendingCount: 0 });
    await markRevealSeen(owner.id, { groupId });
    home = await getHome(owner.id);
    expect(home.groups[0].hasUnseenReveal).toBe(false);
  });
});
