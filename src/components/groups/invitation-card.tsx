import { Icon } from "@/components/icon";
import { ButtonLink } from "@/components/ui/button";
import { formatEventDate, formatPesos, people } from "@/components/format";
import type { InvitationForMeDTO } from "@/features/groups/contract";

/** An invitation addressed to you, on Home. Opens the invite page to accept or decline. */
export function InvitationCard({ invitation }: { invitation: InvitationForMeDTO }) {
  const facts = [
    people(invitation.memberCount),
    invitation.eventAt ? formatEventDate(invitation.eventAt) : null,
    invitation.budget != null ? `${formatPesos(invitation.budget)} budget` : null,
  ].filter(Boolean);
  return (
    <li className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-[var(--shadow-card)] ring-1 ring-separator ring-inset">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent">
          <Icon name="mail" className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-subhead text-ink-2">{invitation.invitedBy.username} invited you to</p>
          <p className="font-display text-title break-words text-ink">{invitation.groupName}</p>
          <p className="text-footnote text-ink-2">{facts.join(" · ")}</p>
        </div>
      </div>
      <ButtonLink href={`/invite/${invitation.token}`} variant="secondary" className="self-stretch">
        See invite
      </ButtonLink>
    </li>
  );
}
