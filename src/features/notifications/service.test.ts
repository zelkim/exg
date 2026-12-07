import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { createUsers } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { sendDueReminders, sendNamesDrawnEmails } from "./service";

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
