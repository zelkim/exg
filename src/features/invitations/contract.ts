import type { IsoDateTime, PersonDTO, Pesos } from "@/features/shared/types";
import type { GroupStatus } from "@/features/groups/contract";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "REVOKED";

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
  group: {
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
  /** True when the signed-in viewer already belongs to the group. */
  viewerIsMember: boolean;
};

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
