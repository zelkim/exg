import { GroupIcon } from "@/components/groups/group-icon";
import { ButtonLink } from "@/components/ui/button";
import { formatEventDate, formatPesos, people } from "@/components/format";
import type { InvitationForMeDTO } from "@/features/groups/contract";

/**
 * An invitation addressed to you, on Home. Laid out like a group card (icon,
 * name, then the facts under a hairline) so the two read as one family, with
 * the action at the foot. Opens the invite page to accept or decline.
 */
export function InvitationCard({ invitation }: { invitation: InvitationForMeDTO }) {
  const facts = [
    people(invitation.memberCount),
    invitation.budget != null ? `${formatPesos(invitation.budget)} budget` : null,
  ].filter(Boolean);
  return (
    <li className="flex flex-col rounded-card bg-surface shadow-[var(--shadow-card)] ring-1 ring-separator ring-inset">
      <div className="flex items-center gap-3.5 px-4 pt-4 pb-3.5">
        <GroupIcon icon={invitation.groupIcon} className="size-14" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-subhead text-ink-2">{invitation.invitedBy.username} invited you to</span>
          <span className="font-display text-title break-words text-ink">{invitation.groupName}</span>
        </div>
      </div>
      <div className="flex flex-col gap-0.5 border-t border-separator px-4 py-2.5 text-footnote text-ink-2">
        <span>{facts.join(" · ")}</span>
        {invitation.eventAt ? <span>Opens {formatEventDate(invitation.eventAt)}</span> : null}
      </div>
      <div className="px-4 pb-4">
        <ButtonLink href={`/invite/${invitation.token}`} variant="secondary" className="w-full">
          See invite
        </ButtonLink>
      </div>
    </li>
  );
}
