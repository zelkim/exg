import type { IsoDateTime, PersonDTO, Pesos } from "@/features/shared/types";
import type { GroupStatus } from "@/features/groups/contract";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "REVOKED";

/** The group as shown to someone deciding whether to join it, by invite or share link. */
export type JoinableGroupDTO = {
  id: string;
  name: string;
  /** Slug of the group's icon; the default when none was picked. */
  icon: string;
  status: GroupStatus;
  eventAt: IsoDateTime | null;
  budget: Pesos | null;
  memberCount: number;
  memberPreview: PersonDTO[];
};

/**
 * What the /invite/[token] page shows. Readable without signing in (the
 * token is the capability), so it only carries what an invitee needs.
 */
export type InvitationViewDTO = {
  token: string;
  status: InvitationStatus;
  /** The address the invite was sent to. */
  email: string;
  invitedBy: PersonDTO;
  group: JoinableGroupDTO;
  /** True when the signed-in viewer already belongs to the group. */
  viewerIsMember: boolean;
};

/**
 * What the /join/[token] page shows: the group's share link, which anyone can
 * use to join while it is gathering. Readable without signing in.
 */
export type JoinLinkViewDTO = {
  token: string;
  /** The organizer, who owns the link. */
  invitedBy: PersonDTO;
  group: JoinableGroupDTO;
  viewerIsMember: boolean;
};

/** The organizer's share link for a group. */
export type JoinLinkDTO = { url: string };

export type InviteResultDTO = {
  invited: string[];
  skipped: { email: string; reason: "ALREADY_MEMBER" | "ALREADY_INVITED" | "INVALID" | "SELF" }[];
};

/**
 * Accepting, declining and revoking can each clear the last pending invite.
 * When that leaves the group with at least MIN_MEMBERS and nobody pending,
 * `ready` is true: the organizer can draw names, and everyone is emailed.
 */
export type ReadyOutcomeDTO = { ready: boolean };
export type AcceptResultDTO = ReadyOutcomeDTO & { groupId: string };
export type JoinResultDTO = { groupId: string };
