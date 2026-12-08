import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { createUsers } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { reshuffleNames } from "@/features/draw/service";
import { getGroupView } from "@/features/groups/service";
import { lastWishlistNudgeAt, nudgeRecipientWishlist, sendDueReminders, sendNamesDrawnEmails } from "./service";

beforeEach(resetDatabase);

const DAY = 86_400_000;

async function groupAt(eventAt: Date | null, status: "GATHERING" | "DRAWN" = "DRAWN") {
  const users = await createUsers(3);
  return db.group.create({
    data: {
      name: `Group ${Math.random()}`,
      ownerId: users[0].id,
      eventAt,
      status,
      drawnAt: status === "DRAWN" ? new Date() : null,
      memberships: { create: users.map((u, i) => ({ userId: u.id, role: i === 0 ? "OWNER" : "MEMBER" })) },
    },
  });
}

describe("sendDueReminders", () => {
  it("emails each member of groups within 3 days exactly once", async () => {
    const now = new Date();
    const soon = await groupAt(new Date(now.getTime() + 2 * DAY));
    const gathering = await groupAt(new Date(now.getTime() + 1 * DAY), "GATHERING");
    await groupAt(new Date(now.getTime() + 5 * DAY));
    await groupAt(new Date(now.getTime() - 1 * DAY));
    await groupAt(null);

    expect(await sendDueReminders(now)).toBe(6);
    expect(testOutbox).toHaveLength(6);
    expect(testOutbox.every((m) => m.subject.includes("is almost here"))).toBe(true);
    expect(testOutbox.some((m) => m.text.includes(`/groups/${soon.id}`))).toBe(true);
    expect(testOutbox.some((m) => m.text.includes(`/groups/${gathering.id}`))).toBe(true);

    // A later run (or a restart) sends nothing new.
    expect(await sendDueReminders(new Date(now.getTime() + 60 * 60 * 1000))).toBe(0);
    expect(testOutbox).toHaveLength(6);
    expect(await db.emailLog.count({ where: { type: "EVENT_REMINDER" } })).toBe(6);
  });

  it("catches a group once it enters the window", async () => {
    const now = new Date();
    await groupAt(new Date(now.getTime() + 4 * DAY));
    expect(await sendDueReminders(now)).toBe(0);
    expect(await sendDueReminders(new Date(now.getTime() + 1.5 * DAY))).toBe(3);
  });
});

describe("sendNamesDrawnEmails", () => {
  it("does nothing for a group that has not drawn", async () => {
    const group = await groupAt(null, "GATHERING");
    expect(await sendNamesDrawnEmails(group.id)).toBe(0);
    expect(testOutbox).toHaveLength(0);
  });
});

describe("nudgeRecipientWishlist", () => {
  /** A drawn group of three: users[0] → users[1] → users[2] → users[0]. */
  async function drawnTrio() {
    const users = await createUsers(3);
    const group = await db.group.create({
      data: {
        name: "Office Kris Kringle",
        ownerId: users[0].id,
        status: "DRAWN",
        drawnAt: new Date(),
        memberships: { create: users.map((u, i) => ({ userId: u.id, role: i === 0 ? "OWNER" : "MEMBER" })) },
        assignments: {
          create: users.map((u, i) => ({ giverId: u.id, receiverId: users[(i + 1) % users.length].id })),
        },
      },
    });
    return { users, group };
  }

  it("emails the recipient without naming the giver", async () => {
    const { users, group } = await drawnTrio();
    const result = await nudgeRecipientWishlist(users[0].id, { groupId: group.id });
    expect(result.ok).toBe(true);
    expect(testOutbox).toHaveLength(1);
    const [email] = testOutbox;
    expect(email.to).toBe(users[1].email);
    expect(email.subject).toContain("Office Kris Kringle");
    expect(email.text).toContain("/wishlist");
    for (const leak of [users[0].username!, users[0].email]) {
      expect(email.text).not.toContain(leak);
      expect(email.html).not.toContain(leak);
    }
  });

  it("allows one reminder a day per recipient", async () => {
    const { users, group } = await drawnTrio();
    const now = new Date();
    expect((await nudgeRecipientWishlist(users[0].id, { groupId: group.id }, now)).ok).toBe(true);
    expect(await nudgeRecipientWishlist(users[0].id, { groupId: group.id }, new Date(now.getTime() + DAY - 60_000))).toMatchObject({
      ok: false,
      error: { code: "RATE_LIMITED" },
    });
    expect(await lastWishlistNudgeAt(group.id, users[1].id, new Date(now.getTime() + 60_000))).not.toBeNull();
    expect(await lastWishlistNudgeAt(group.id, users[1].id, new Date(now.getTime() + DAY + 60_000))).toBeNull();
    expect((await nudgeRecipientWishlist(users[0].id, { groupId: group.id }, new Date(now.getTime() + DAY + 60_000))).ok).toBe(true);
    expect(testOutbox).toHaveLength(2);
  });

  it("refuses once the recipient has a wishlist", async () => {
    const { users, group } = await drawnTrio();
    await db.wishlistItem.create({ data: { userId: users[1].id, title: "Mug", source: "MANUAL", position: 0 } });
    expect(await nudgeRecipientWishlist(users[0].id, { groupId: group.id })).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    expect(testOutbox).toHaveLength(0);
  });

  it("only works for someone who drew a person in that group", async () => {
    const { group } = await drawnTrio();
    const [outsider] = await createUsers(1);
    expect(await nudgeRecipientWishlist(outsider.id, { groupId: group.id })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await nudgeRecipientWishlist(outsider.id, { groupId: "" })).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(testOutbox).toHaveLength(0);
  });

  it("shows on the giver's group view, and a reshuffle clears it", async () => {
    const { users, group } = await drawnTrio();
    await nudgeRecipientWishlist(users[0].id, { groupId: group.id });
    const view = await getGroupView(users[0].id, group.id);
    expect(view?.status === "DRAWN" && view.wishlistNudgedAt).toBeTruthy();
    const other = await getGroupView(users[1].id, group.id);
    expect(other?.status === "DRAWN" && other.wishlistNudgedAt).toBeNull();

    expect((await reshuffleNames(users[0].id, { groupId: group.id })).ok).toBe(true);
    expect(await db.emailLog.count({ where: { groupId: group.id, type: "WISHLIST_NUDGE" } })).toBe(0);
  });
});
