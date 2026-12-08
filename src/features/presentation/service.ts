import { randomInt } from "node:crypto";
import { lockOwnGroup } from "@/features/draw/service";
import type { ActionResult } from "@/features/shared/result";
import type { PersonDTO } from "@/features/shared/types";
import { groupIconEntry } from "@/illustrations/groups/manifest";
import { db, type Tx } from "@/lib/db";
import { personSelect, toPerson } from "@/lib/people";
import { inTransaction, refuse } from "@/lib/transaction";
import { validationFailure } from "@/lib/validation";
import {
  clampStep,
  finaleStep,
  presentationUnlocksAt,
  revealedCount,
  stepKind,
  type GroupPresentationDTO,
  type PairDTO,
  type PresentationDTO,
  type PresentationLockReason,
  type PresentationScene,
  type PresentationState,
} from "./contract";
import { goToStepSchema, startPresentationSchema } from "./schema";

type Client = Tx | typeof db;

/** Groups drawn before `drawnAt` was recorded compare equal to each other, never to a real draw time. */
const drawKey = (drawnAt: Date | null) => (drawnAt ?? new Date(0)).getTime();

type Lock = { reason: PresentationLockReason; unlocksAt: Date | null } | null;

/** Why the presentation is closed right now, or null when it is open. */
function lockOf(group: { status: string; eventAt: Date | null }, now: Date): Lock {
  const unlocksAt = group.eventAt ? presentationUnlocksAt(group.eventAt) : null;
  if (group.status !== "DRAWN") return { reason: "NOT_DRAWN", unlocksAt };
  if (!unlocksAt) return { reason: "NO_DATE", unlocksAt };
  if (now.getTime() < unlocksAt.getTime()) return { reason: "BEFORE_EVENT_DAY", unlocksAt };
  return null;
}

const LOCK_MESSAGES: Record<PresentationLockReason, string> = {
  NOT_DRAWN: "Draw names before presenting.",
  NO_DATE: "Set a party date to present.",
  BEFORE_EVENT_DAY: "Presentation mode opens on the day of the party.",
};

/** Everything a DTO is built from, minus the assignments (read only when a show is live). */
async function loadShow(client: Client, groupId: string) {
  const group = await client.group.findUnique({
    where: { id: groupId },
    select: {
      id: true,
      name: true,
      icon: true,
      status: true,
      eventAt: true,
      drawnAt: true,
      ownerId: true,
      memberships: { orderBy: { joinedAt: "asc" }, select: { userId: true, user: { select: personSelect } } },
      presentation: true,
    },
  });
  if (!group) return null;
  // A row from an earlier draw (reshuffle clears it, but be safe) counts as not started.
  const row = group.presentation && drawKey(group.presentation.drawnAt) === drawKey(group.drawnAt) ? group.presentation : null;
  return { ...group, presentation: row };
}

type Show = NonNullable<Awaited<ReturnType<typeof loadShow>>>;

/**
 * The draw's pairs in show order: the loop walked from the start giver, so
 * each receiver gives next. Reads the assignment table; the caller decides
 * how much of it leaves the server.
 */
async function loopPairs(client: Client, show: Show, startGiverId: string): Promise<PairDTO[]> {
  const assignments = await client.assignment.findMany({
    where: { groupId: show.id },
    select: { giverId: true, receiverId: true },
  });
  const people = new Map(show.memberships.map((m) => [m.userId, toPerson(m.user)]));
  const next = new Map(assignments.map((a) => [a.giverId, a.receiverId]));

  const order: { giverId: string; receiverId: string }[] = [];
  const seen = new Set<string>();
  for (let giverId = startGiverId; next.has(giverId) && !seen.has(giverId); giverId = next.get(giverId)!) {
    seen.add(giverId);
    order.push({ giverId, receiverId: next.get(giverId)! });
  }
  // A Sattolo draw is one loop, so the walk covers everyone. If it ever does not, show the rest in join order.
  for (const { userId } of show.memberships) {
    const receiverId = next.get(userId);
    if (!seen.has(userId) && receiverId !== undefined) {
      seen.add(userId);
      order.push({ giverId: userId, receiverId });
    }
  }

  const pairs: PairDTO[] = [];
  for (const { giverId, receiverId } of order) {
    const giver = people.get(giverId);
    const receiver = people.get(receiverId);
    if (giver && receiver) pairs.push({ giver, receiver });
  }
  return pairs;
}

/** Only the pairs revealed at `step` (and the giver who is up) make it into the state. */
function liveState(pairs: PairDTO[], step: number, updatedAt: Date): PresentationState {
  const n = pairs.length;
  const s = clampStep(step, n);
  const kind = stepKind(s, n);
  let scene: PresentationScene;
  switch (kind.kind) {
    case "TITLE":
      scene = { kind: "TITLE" };
      break;
    case "GIVER":
      scene = { kind: "GIVER", pairIndex: kind.pairIndex, giver: pairs[kind.pairIndex].giver };
      break;
    case "RECEIVER":
      scene = { kind: "RECEIVER", pairIndex: kind.pairIndex, ...pairs[kind.pairIndex] };
      break;
    case "FINALE":
      scene = { kind: "FINALE", loop: pairs.map((p) => p.giver) };
      break;
  }
  return {
    kind: "LIVE",
    step: s,
    lastStep: finaleStep(n),
    scene,
    revealed: pairs.slice(0, revealedCount(s, n)),
    version: `${updatedAt.toISOString()}:${s}`,
  };
}

async function toDTO(
  client: Client,
  userId: string,
  show: Show,
  now: Date,
  /** The loop for `show.presentation`, when the caller already walked it. */
  knownPairs?: PairDTO[],
): Promise<PresentationDTO> {
  const owner = show.memberships.find((m) => m.userId === show.ownerId);
  const organizer: PersonDTO = owner ? toPerson(owner.user) : { id: show.ownerId, username: "the organizer", avatarUrl: null };
  const base = {
    group: {
      id: show.id,
      name: show.name,
      icon: groupIconEntry(show.icon).slug,
      memberCount: show.memberships.length,
      organizer,
    },
    isOwner: show.ownerId === userId,
  };

  const lock = lockOf(show, now);
  if (lock) return { ...base, state: { kind: "LOCKED", reason: lock.reason, unlocksAt: lock.unlocksAt?.toISOString() ?? null } };
  const row = show.presentation;
  if (!row) return { ...base, state: { kind: "NOT_STARTED" } };
  const pairs = knownPairs ?? (await loopPairs(client, show, row.startGiverId));
  return { ...base, state: liveState(pairs, row.step, row.updatedAt) };
}

/** Members only; null for non-members or a missing group. */
export async function getPresentation(userId: string, groupId: string): Promise<PresentationDTO | null> {
  if (typeof groupId !== "string" || groupId.length === 0 || groupId.length > 64) return null;
  const show = await loadShow(db, groupId);
  if (!show || !show.memberships.some((m) => m.userId === userId)) return null;
  return toDTO(db, userId, show, new Date());
}

/** Inside a transaction: locks the group, checks the caller organizes it and that the show is open. */
async function openShowForOrganizer(tx: Tx, groupId: string, userId: string, now: Date): Promise<Show> {
  await lockOwnGroup(tx, groupId, userId, "run the presentation");
  const show = await loadShow(tx, groupId);
  if (!show) return refuse("NOT_FOUND", "That group does not exist.");
  const lock = lockOf(show, now);
  if (lock) return refuse("CONFLICT", LOCK_MESSAGES[lock.reason]);
  return show;
}

/** Organizer only, names drawn, on or after event day. (Re)starts at step 0 from a random giver. */
export async function startPresentation(userId: string, input: unknown): Promise<ActionResult<PresentationDTO>> {
  const parsed = startPresentationSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { groupId } = parsed.data;

  return inTransaction(async (tx) => {
    const now = new Date();
    const show = await openShowForOrganizer(tx, groupId, userId, now);
    const startGiverId = show.memberships[randomInt(show.memberships.length)].userId;
    const drawnAt = show.drawnAt ?? new Date(0);
    const row = await tx.presentation.upsert({
      where: { groupId },
      create: { groupId, startGiverId, step: 0, drawnAt },
      update: { startGiverId, step: 0, drawnAt, startedAt: now },
    });
    return toDTO(tx, userId, { ...show, presentation: row }, now);
  });
}

/** Organizer only. Absolute step, clamped to 0..2n+1, so repeating a press is harmless. */
export async function goToStep(userId: string, input: unknown): Promise<ActionResult<PresentationDTO>> {
  const parsed = goToStepSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { groupId, step } = parsed.data;

  return inTransaction(async (tx) => {
    const now = new Date();
    const show = await openShowForOrganizer(tx, groupId, userId, now);
    let row = show.presentation;
    if (!row) return refuse("CONFLICT", "Start the presentation first.");
    const pairs = await loopPairs(tx, show, row.startGiverId);
    const target = clampStep(step, pairs.length);
    if (target !== row.step) row = await tx.presentation.update({ where: { groupId }, data: { step: target } });
    return toDTO(tx, userId, { ...show, presentation: row }, now, pairs);
  });
}

/** For the group page (DrawnGroupDTO.presentation). Call only for drawn groups. */
export async function getGroupPresentation(
  groupId: string,
  eventAt: Date | null,
  drawnAt: Date | null,
): Promise<GroupPresentationDTO> {
  const unlocksAt = eventAt ? presentationUnlocksAt(eventAt) : null;
  const unlocked = unlocksAt !== null && Date.now() >= unlocksAt.getTime();
  const row = unlocked
    ? await db.presentation.findUnique({ where: { groupId }, select: { drawnAt: true } })
    : null;
  return {
    unlocksAt: unlocksAt?.toISOString() ?? null,
    unlocked,
    live: row !== null && drawKey(row.drawnAt) === drawKey(drawnAt),
  };
}
