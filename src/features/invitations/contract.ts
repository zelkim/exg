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
 * When that happens (and the group has at least MIN_MEMBERS), names are drawn
 * in the same request and `drawn` is true.
 */
export type DrawOutcomeDTO = { drawn: boolean };
export type AcceptResultDTO = DrawOutcomeDTO & { groupId: string };
