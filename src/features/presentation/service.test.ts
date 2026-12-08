import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { createUser, createUsers } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { drawNames, reshuffleNames } from "@/features/draw/service";
import { createGroup, getGroupView } from "@/features/groups/service";
import { acceptInvitation } from "@/features/invitations/service";
import type { ActionResult } from "@/features/shared/result";
import { finaleStep, revealedCount, type PresentationDTO } from "./contract";
import { getGroupPresentation, getPresentation, goToStep, startPresentation } from "./service";

/** 7pm on Christmas Eve in Manila. */
const EVENT_AT = new Date("2026-12-24T11:00:00.000Z");
/** Midnight in Manila at the start of Dec 24. */
const UNLOCKS_AT = new Date("2026-12-23T16:00:00.000Z");
/** Morning of the event day, Manila. */
const EVENT_MORNING = new Date("2026-12-24T01:00:00.000Z");

beforeEach(async () => {
  // Only Date is faked, so Prisma's and pg's timers keep running.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(EVENT_MORNING);
  await resetDatabase();
});
afterEach(() => {
  vi.useRealTimers();
});

/** The organizer plus `n - 1` members who all accepted; drawn unless `draw: false`. */
async function groupOf(n: number, options: { draw?: boolean; eventAt?: Date | null } = {}) {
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
  if (options.draw !== false) {
    const drawn = await drawNames(owner.id, { groupId });
    if (!drawn.ok) throw new Error(drawn.error.message);
  }
  const eventAt = options.eventAt === undefined ? EVENT_AT : options.eventAt;
  await db.group.update({ where: { id: groupId }, data: { eventAt } });
  return { owner, others, members: [owner, ...others], groupId };
}

function data<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
  return result.data;
}

async function presentationFor(userId: string, groupId: string): Promise<PresentationDTO> {
  const dto = await getPresentation(userId, groupId);
  if (!dto) throw new Error("expected a presentation DTO");
  return dto;
}

/** The draw's loop, walked from the presentation's start giver: loop[i] gives to loop[i + 1]. */
async function loopFromDb(groupId: string) {
  const row = await db.presentation.findUniqueOrThrow({ where: { groupId } });
  const assignments = await db.assignment.findMany({ where: { groupId } });
  const next = new Map(assignments.map((a) => [a.giverId, a.receiverId]));
  const loop = [row.startGiverId];
  while (loop.length < assignments.length) loop.push(next.get(loop.at(-1)!)!);
  return loop;
}

describe("locks", () => {
  it("is locked until names are drawn", async () => {
    const { owner, groupId } = await groupOf(3, { draw: false });
    const dto = await presentationFor(owner.id, groupId);
    expect(dto.state).toEqual({ kind: "LOCKED", reason: "NOT_DRAWN", unlocksAt: UNLOCKS_AT.toISOString() });
    expect(await startPresentation(owner.id, { groupId })).toEqual({
      ok: false,
      error: { code: "CONFLICT", message: "Draw names before presenting." },
    });
    expect(await db.presentation.count()).toBe(0);
  });

  it("is locked when the group has no event date", async () => {
    const { owner, groupId } = await groupOf(3, { eventAt: null });
    expect((await presentationFor(owner.id, groupId)).state).toEqual({ kind: "LOCKED", reason: "NO_DATE", unlocksAt: null });
    expect(await startPresentation(owner.id, { groupId })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT", message: "Set a party date to present." },
    });
    expect((await getGroupView(owner.id, groupId))).toMatchObject({
      presentation: { unlocksAt: null, unlocked: false, live: false },
    });
  });

  it("opens at midnight Manila on the event day, and stays open after", async () => {
    vi.setSystemTime(new Date(UNLOCKS_AT.getTime() - 1));
    const { owner, others, groupId } = await groupOf(3);
    expect((await presentationFor(owner.id, groupId)).state).toEqual({
      kind: "LOCKED",
      reason: "BEFORE_EVENT_DAY",
      unlocksAt: "2026-12-23T16:00:00.000Z",
    });
    expect(await startPresentation(owner.id, { groupId })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT", message: "Presentation mode opens on the day of the party." },
    });
    expect(await getGroupView(owner.id, groupId)).toMatchObject({
      presentation: { unlocksAt: UNLOCKS_AT.toISOString(), unlocked: false, live: false },
    });

    vi.setSystemTime(UNLOCKS_AT);
    expect((await presentationFor(owner.id, groupId)).state).toEqual({ kind: "NOT_STARTED" });
    expect((await presentationFor(others[0].id, groupId)).state).toEqual({ kind: "NOT_STARTED" });
    expect(await getGroupView(others[0].id, groupId)).toMatchObject({
      presentation: { unlocksAt: UNLOCKS_AT.toISOString(), unlocked: true, live: false },
    });
    expect(data(await startPresentation(owner.id, { groupId })).state).toMatchObject({ kind: "LIVE", step: 0 });

    vi.setSystemTime(new Date("2027-01-15T00:00:00.000Z"));
    expect((await presentationFor(others[0].id, groupId)).state).toMatchObject({ kind: "LIVE", step: 0 });
  });

  it("locks a running show again if the date moves to a later day", async () => {
    const { owner, groupId } = await groupOf(3);
    data(await startPresentation(owner.id, { groupId }));
    await db.group.update({ where: { id: groupId }, data: { eventAt: new Date("2026-12-31T11:00:00.000Z") } });
    expect((await presentationFor(owner.id, groupId)).state).toMatchObject({ kind: "LOCKED", reason: "BEFORE_EVENT_DAY" });
    expect(await goToStep(owner.id, { groupId, step: 1 })).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    expect(await getGroupView(owner.id, groupId)).toMatchObject({ presentation: { unlocked: false, live: false } });
  });
});

describe("access", () => {
  it("only the organizer can start or step; members can watch", async () => {
    const { owner, others, groupId } = await groupOf(3);
    const forbidden = { ok: false, error: { code: "FORBIDDEN", message: "Only the organizer can run the presentation." } };
    expect(await startPresentation(others[0].id, { groupId })).toEqual(forbidden);
    data(await startPresentation(owner.id, { groupId }));
    expect(await goToStep(others[0].id, { groupId, step: 1 })).toEqual(forbidden);

    const asMember = await presentationFor(others[0].id, groupId);
    expect(asMember.isOwner).toBe(false);
    expect(asMember.state).toMatchObject({ kind: "LIVE", step: 0 });
    const asOwner = await presentationFor(owner.id, groupId);
    expect(asOwner.isOwner).toBe(true);
    expect(asOwner.group).toEqual({
      id: groupId,
      name: "Barkada",
      icon: "mystery-gift",
      memberCount: 3,
      organizer: { id: owner.id, username: owner.username, avatarUrl: null },
    });
  });

  it("non-members and missing groups get nothing", async () => {
    const { owner, groupId } = await groupOf(3);
    const stranger = await createUser();
    data(await startPresentation(owner.id, { groupId }));
    expect(await getPresentation(stranger.id, groupId)).toBeNull();
    expect(await getPresentation(owner.id, "no-such-group")).toBeNull();
    expect(await getPresentation(owner.id, "")).toBeNull();
    const notFound = { ok: false, error: { code: "NOT_FOUND", message: "That group does not exist." } };
    expect(await startPresentation(stranger.id, { groupId })).toEqual(notFound);
    expect(await goToStep(stranger.id, { groupId, step: 1 })).toEqual(notFound);
    expect(await startPresentation(owner.id, { groupId: "no-such-group" })).toEqual(notFound);
  });

  it("validates input", async () => {
    const { owner, groupId } = await groupOf(3);
    data(await startPresentation(owner.id, { groupId }));
    for (const bad of [{ groupId, step: 1.5 }, { groupId, step: "2" }, { groupId }, { groupId: "", step: 1 }, null]) {
      expect(await goToStep(owner.id, bad)).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    }
    expect(await startPresentation(owner.id, { groupId: "x".repeat(65) })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
  });
});

describe("running the show", () => {
  it("goToStep before start is refused", async () => {
    const { owner, groupId } = await groupOf(3);
    expect(await goToStep(owner.id, { groupId, step: 1 })).toEqual({
      ok: false,
      error: { code: "CONFLICT", message: "Start the presentation first." },
    });
  });

  it("follows the loop from the start giver through every member and back", async () => {
    const { owner, members, groupId } = await groupOf(6);
    data(await startPresentation(owner.id, { groupId }));
    const loop = await loopFromDb(groupId);
    expect(new Set(loop)).toEqual(new Set(members.map((m) => m.id)));

    const finale = data(await goToStep(owner.id, { groupId, step: finaleStep(6) }));
    expect(finale.state.kind).toBe("LIVE");
    if (finale.state.kind !== "LIVE") return;
    expect(finale.state.scene).toMatchObject({ kind: "FINALE" });
    if (finale.state.scene.kind !== "FINALE") return;
    expect(finale.state.scene.loop.map((p) => p.id)).toEqual(loop);

    const assignments = await db.assignment.findMany({ where: { groupId } });
    const next = new Map(assignments.map((a) => [a.giverId, a.receiverId]));
    const pairs = finale.state.revealed.map((p) => [p.giver.id, p.receiver.id]);
    expect(pairs).toHaveLength(6);
    for (const [i, [giver, receiver]] of pairs.entries()) {
      expect(next.get(giver)).toBe(receiver);
      // Each receiver gives next, and the last one closes the loop.
      expect(receiver).toBe(pairs[(i + 1) % 6][0]);
    }
    expect(pairs[0][0]).toBe(loop[0]);
    expect(pairs[5][1]).toBe(loop[0]);
  });

  it("at every step, sends only the pairs revealed so far", async () => {
    const n = 5;
    const { owner, others, members, groupId } = await groupOf(n);
    data(await startPresentation(owner.id, { groupId }));
    const loop = await loopFromDb(groupId);
    const everyId = members.map((m) => m.id);

    for (let step = 0; step <= finaleStep(n); step++) {
      const result = data(await goToStep(owner.id, { groupId, step }));
      const k = revealedCount(step, n);
      // Revealed pairs 0..k-1 name loop[0..k]; while pair k's giver is up, loop[k] is shown too.
      const expected = step === 0 ? [] : step === finaleStep(n) ? loop : loop.slice(0, k + 1);

      for (const dto of [result, await presentationFor(owner.id, groupId), await presentationFor(others[1].id, groupId)]) {
        expect(dto.state).toMatchObject({ kind: "LIVE", step, lastStep: finaleStep(n) });
        if (dto.state.kind !== "LIVE") throw new Error("not live");
        expect(dto.state.revealed).toHaveLength(k);
        const stateJson = JSON.stringify(dto.state);
        expect(everyId.filter((id) => stateJson.includes(id)).toSorted()).toEqual([...expected].toSorted());
        // Outside the state, only the organizer is named.
        const groupJson = JSON.stringify(dto.group);
        expect(everyId.filter((id) => groupJson.includes(id))).toEqual([owner.id]);
        // Revealed in show order, and nothing past pair k - 1.
        expect(dto.state.revealed.map((p) => [p.giver.id, p.receiver.id])).toEqual(
          loop.slice(0, k).map((giver, i) => [giver, loop[(i + 1) % n]]),
        );
      }
      const scene = result.state.kind === "LIVE" ? result.state.scene : null;
      if (step === 0) expect(scene).toEqual({ kind: "TITLE" });
      else if (step === finaleStep(n)) expect(scene).toMatchObject({ kind: "FINALE" });
      else if (step % 2 === 1) {
        expect(scene).toMatchObject({ kind: "GIVER", pairIndex: k, giver: { id: loop[k] } });
        expect(scene).not.toHaveProperty("receiver");
      } else {
        expect(scene).toMatchObject({
          kind: "RECEIVER",
          pairIndex: k - 1,
          giver: { id: loop[k - 1] },
          receiver: { id: loop[k % n] },
        });
      }
    }
  });

  it("clamps steps into 0..2n+1", async () => {
    const { owner, groupId } = await groupOf(4);
    data(await startPresentation(owner.id, { groupId }));
    expect(data(await goToStep(owner.id, { groupId, step: 999 })).state).toMatchObject({ step: 9, lastStep: 9 });
    expect(data(await goToStep(owner.id, { groupId, step: -3 })).state).toMatchObject({ step: 0 });
    expect((await db.presentation.findUniqueOrThrow({ where: { groupId } })).step).toBe(0);
  });

  it("going to the same step twice changes nothing", async () => {
    const { owner, groupId } = await groupOf(3);
    data(await startPresentation(owner.id, { groupId }));
    const first = data(await goToStep(owner.id, { groupId, step: 3 }));
    const before = await db.presentation.findUniqueOrThrow({ where: { groupId } });

    vi.setSystemTime(new Date(EVENT_MORNING.getTime() + 60_000));
    const again = data(await goToStep(owner.id, { groupId, step: 3 }));
    const after = await db.presentation.findUniqueOrThrow({ where: { groupId } });
    expect(after.updatedAt).toEqual(before.updatedAt);
    expect(again).toEqual(first);

    const moved = data(await goToStep(owner.id, { groupId, step: 4 }));
    const version = (dto: PresentationDTO) => (dto.state.kind === "LIVE" ? dto.state.version : null);
    expect(version(moved)).not.toBe(version(first));
    expect((await db.presentation.findUniqueOrThrow({ where: { groupId } })).updatedAt).not.toEqual(before.updatedAt);
  });

  it("starting again restarts at the title card", async () => {
    const { owner, groupId } = await groupOf(3);
    const first = data(await startPresentation(owner.id, { groupId }));
    data(await goToStep(owner.id, { groupId, step: 5 }));
    vi.setSystemTime(new Date(EVENT_MORNING.getTime() + 60_000));
    const restarted = data(await startPresentation(owner.id, { groupId }));
    expect(restarted.state).toMatchObject({ kind: "LIVE", step: 0, revealed: [], scene: { kind: "TITLE" } });
    if (restarted.state.kind !== "LIVE" || first.state.kind !== "LIVE") return;
    expect(restarted.state.version).not.toBe(first.state.version);
    const row = await db.presentation.findUniqueOrThrow({ where: { groupId } });
    expect(row.startedAt.getTime()).toBe(EVENT_MORNING.getTime() + 60_000);
    expect(await db.presentation.count()).toBe(1);
  });
});

describe("with the group page and the draw", () => {
  it("the group page reports a live show to members", async () => {
    const { owner, others, groupId } = await groupOf(3);
    expect(await getGroupView(others[0].id, groupId)).toMatchObject({
      presentation: { unlocksAt: UNLOCKS_AT.toISOString(), unlocked: true, live: false },
    });
    data(await startPresentation(owner.id, { groupId }));
    expect(await getGroupView(others[0].id, groupId)).toMatchObject({
      presentation: { unlocksAt: UNLOCKS_AT.toISOString(), unlocked: true, live: true },
    });
  });

  it("reshuffling deletes the presentation", async () => {
    const { owner, others, groupId } = await groupOf(3);
    data(await startPresentation(owner.id, { groupId }));
    data(await goToStep(owner.id, { groupId, step: 4 }));
    expect(await reshuffleNames(owner.id, { groupId })).toEqual({ ok: true, data: undefined });
    expect(await db.presentation.count({ where: { groupId } })).toBe(0);
    expect((await presentationFor(others[0].id, groupId)).state).toEqual({ kind: "NOT_STARTED" });
    expect(await getGroupView(others[0].id, groupId)).toMatchObject({ presentation: { live: false } });
    expect(await goToStep(owner.id, { groupId, step: 1 })).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
  });

  it("treats a row from an earlier draw as not started", async () => {
    const { owner, groupId } = await groupOf(3);
    data(await startPresentation(owner.id, { groupId }));
    await db.presentation.update({ where: { groupId }, data: { drawnAt: new Date("2026-01-01T00:00:00.000Z") } });
    expect((await presentationFor(owner.id, groupId)).state).toEqual({ kind: "NOT_STARTED" });
    const group = await db.group.findUniqueOrThrow({ where: { id: groupId } });
    expect(await getGroupPresentation(groupId, group.eventAt, group.drawnAt)).toMatchObject({ live: false });
    expect(await goToStep(owner.id, { groupId, step: 1 })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT", message: "Start the presentation first." },
    });
    // Starting again takes over the row for the current draw.
    data(await startPresentation(owner.id, { groupId }));
    expect(data(await goToStep(owner.id, { groupId, step: 1 })).state).toMatchObject({ kind: "LIVE", step: 1 });
  });
});
