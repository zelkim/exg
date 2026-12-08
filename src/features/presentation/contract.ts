/**
 * Presentation mode: on event day the organizer puts the group on a big
 * screen and reveals, one pair at a time, who gives to whom. Members follow
 * along on their phones. The show follows the draw's single loop, so each
 * receiver is the next giver.
 *
 * Privacy: a DTO only ever carries the pairs revealed up to the current step.
 * Unrevealed pairs never leave the server, not even to the organizer.
 *
 * Shared by server and client: types and pure helpers only.
 */
import type { GroupIconSlug } from "@/features/groups/contract";
import { manilaStartOfDay } from "@/features/shared/time";
import type { IsoDateTime, PersonDTO } from "@/features/shared/types";

export type PairDTO = { giver: PersonDTO; receiver: PersonDTO };

/**
 * What the screen shows at a step. For n members (n pairs):
 *   0        TITLE
 *   2i + 1   GIVER     pair i's giver is up (receiver still hidden)
 *   2i + 2   RECEIVER  pair i revealed
 *   2n + 1   FINALE    the whole loop
 */
export type PresentationScene =
  | { kind: "TITLE" }
  | { kind: "GIVER"; pairIndex: number; giver: PersonDTO }
  | { kind: "RECEIVER"; pairIndex: number; giver: PersonDTO; receiver: PersonDTO }
  /** Everyone in loop order: loop[i] gives to loop[i + 1], and the last gives to loop[0]. */
  | { kind: "FINALE"; loop: PersonDTO[] };

export type PresentationLockReason =
  /** Names are not drawn yet. */
  | "NOT_DRAWN"
  /** The group has no event date, so there is no event day. */
  | "NO_DATE"
  /** Opens at the start of the event day, Manila time. */
  | "BEFORE_EVENT_DAY";

export type PresentationState =
  | { kind: "LOCKED"; reason: PresentationLockReason; unlocksAt: IsoDateTime | null }
  /** Unlocked, but the organizer has not started it. */
  | { kind: "NOT_STARTED" }
  | {
      kind: "LIVE";
      step: number;
      /** 2n + 1, the finale. */
      lastStep: number;
      scene: PresentationScene;
      /** Pairs fully revealed so far, in show order (all n at the finale). */
      revealed: PairDTO[];
      /** Changes on every step change or restart; clients compare it to skip redundant renders. */
      version: string;
    };

export type PresentationDTO = {
  group: {
    id: string;
    name: string;
    icon: GroupIconSlug;
    memberCount: number;
    organizer: PersonDTO;
  };
  /** True for the organizer, who drives the show. */
  isOwner: boolean;
  state: PresentationState;
};

/** For the group page: whether to offer the big-screen button or a "Live now" card. */
export type GroupPresentationDTO = {
  /** Start of the event day in Manila; null when the group has no event date. */
  unlocksAt: IsoDateTime | null;
  unlocked: boolean;
  /** The organizer has started it (members get a "Live now" card). */
  live: boolean;
};

export type StartPresentationInput = { groupId: string };
export type GoToStepInput = { groupId: string; step: number };

/* ---------- pure helpers ---------- */

export const finaleStep = (memberCount: number) => 2 * memberCount + 1;

export type StepKind =
  | { kind: "TITLE" }
  | { kind: "GIVER"; pairIndex: number }
  | { kind: "RECEIVER"; pairIndex: number }
  | { kind: "FINALE" };

/** Which scene a step is, for a group of `memberCount` (steps outside 0..finale are clamped). */
export function stepKind(step: number, memberCount: number): StepKind {
  const last = finaleStep(memberCount);
  const s = clampStep(step, memberCount);
  if (s === 0) return { kind: "TITLE" };
  if (s === last) return { kind: "FINALE" };
  const pairIndex = Math.floor((s - 1) / 2);
  return s % 2 === 1 ? { kind: "GIVER", pairIndex } : { kind: "RECEIVER", pairIndex };
}

/** How many pairs are fully revealed at a step. */
export function revealedCount(step: number, memberCount: number): number {
  const s = clampStep(step, memberCount);
  if (s === finaleStep(memberCount)) return memberCount;
  return Math.floor(s / 2);
}

export function clampStep(step: number, memberCount: number): number {
  if (!Number.isFinite(step)) return 0;
  return Math.min(Math.max(Math.trunc(step), 0), finaleStep(memberCount));
}

/** The presentation opens at midnight (Manila) on the event's calendar day, and stays open after. */
export function presentationUnlocksAt(eventAt: Date | IsoDateTime): Date {
  return manilaStartOfDay(typeof eventAt === "string" ? new Date(eventAt) : eventAt);
}
