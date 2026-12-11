import type { GroupPresentationDTO } from "@/features/presentation/contract";
import type { IsoDateTime, PersonDTO, Pesos } from "@/features/shared/types";
import type { WishlistItemDTO } from "@/features/wishlist/contract";

export type GroupStatus = "GATHERING" | "DRAWN";

/** The draw needs at least this many members (organizer included). */
export const MIN_MEMBERS = 3;
export const GROUP_NAME_MAX = 60;

/** Everyone invited has answered and there are enough people: the organizer can draw names. */
export const readyToDraw = (memberCount: number, pendingCount: number) =>
  pendingCount === 0 && memberCount >= MIN_MEMBERS;
/** Maximum invitees accepted in one request. Bigger groups are pointed to the share link. */
export const MAX_INVITES_PER_REQUEST = 15;

export type GroupMemberDTO = PersonDTO & { isOwner: boolean; isYou: boolean };

/** Someone invited who has not accepted yet. */
export type PendingInviteDTO = {
  id: string;
  email: string;
  /** Set when that email already belongs to an account. */
  person: PersonDTO | null;
  lastSentAt: IsoDateTime;
};

/**
 * Slug of a group icon, from src/illustrations/groups/manifest.ts. Groups that
 * never picked one get the default, so a DTO always carries a drawable icon.
 */
export type GroupIconSlug = string;

/** A group as listed on the home screen. */
export type GroupSummaryDTO = {
  id: string;
  name: string;
  icon: GroupIconSlug;
  status: GroupStatus;
  /** Optional opening date. Only used for the countdown and a reminder email. */
  eventAt: IsoDateTime | null;
  budget: Pesos | null;
  memberCount: number;
  pendingCount: number;
  /** Up to 5 members, for an avatar stack. */
  memberPreview: PersonDTO[];
  isOwner: boolean;
  /** True when names are drawn and you have not watched your reveal yet. */
  hasUnseenReveal: boolean;
};

/** An invitation addressed to the signed-in user's email. */
export type InvitationForMeDTO = {
  token: string;
  groupId: string;
  groupName: string;
  groupIcon: GroupIconSlug;
  invitedBy: PersonDTO;
  memberCount: number;
  eventAt: IsoDateTime | null;
  budget: Pesos | null;
};

export type HomeDTO = {
  groups: GroupSummaryDTO[];
  invitations: InvitationForMeDTO[];
};

type GroupBase = {
  id: string;
  name: string;
  icon: GroupIconSlug;
  eventAt: IsoDateTime | null;
  budget: Pesos | null;
  isOwner: boolean;
  members: GroupMemberDTO[];
  createdAt: IsoDateTime;
};

/** Still waiting on invites: show who has joined and who we are waiting for. */
export type GatheringGroupDTO = GroupBase & {
  status: "GATHERING";
  pending: PendingInviteDTO[];
  /** How many items are on your own wishlist (to prompt setting it up). */
  myWishlistCount: number;
  /** The share link, for the organizer only. Null until they first ask for it. */
  joinLink: string | null;
};

/**
 * Names are drawn. Only YOUR recipient is ever included; nobody can see who
 * drew them. `revealSeen` is false until markRevealSeen is called: play the
 * reveal when it is false.
 */
export type DrawnGroupDTO = GroupBase & {
  status: "DRAWN";
  drawnAt: IsoDateTime;
  revealSeen: boolean;
  recipient: PersonDTO;
  /** In the recipient's own preferred order. */
  recipientWishlist: WishlistItemDTO[];
  /**
   * When you last emailed your recipient (anonymously) to fill in their empty
   * wishlist, while that still blocks another reminder; null when you can send one.
   */
  wishlistNudgedAt: IsoDateTime | null;
  /** Event-day presentation mode: big-screen button for the organizer, "Live now" card for members. */
  presentation: GroupPresentationDTO;
};

export type GroupViewDTO = GatheringGroupDTO | DrawnGroupDTO;

export type CreateGroupInput = {
  name: string;
  /** Omit or null for the default icon. */
  icon?: GroupIconSlug | null;
  eventAt?: IsoDateTime | null;
  budget?: Pesos | null;
  /** May be empty; more can be invited later while the group is gathering. */
  inviteEmails: string[];
};

export type UpdateGroupInput = {
  groupId: string;
  name?: string;
  /** Null goes back to the default icon. */
  icon?: GroupIconSlug | null;
  eventAt?: IsoDateTime | null;
  budget?: Pesos | null;
};
