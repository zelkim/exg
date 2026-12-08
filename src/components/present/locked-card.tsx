import { formatEventDate } from "@/components/format";
import { GroupIcon } from "@/components/groups/group-icon";
import { ButtonLink } from "@/components/ui/button";
import type { PresentationDTO, PresentationLockReason } from "@/features/presentation/contract";
import type { IsoDateTime } from "@/features/shared/types";

type Audience = "organizer" | "member";

function copy(reason: PresentationLockReason, unlocksAt: IsoDateTime | null, audience: Audience, organizer: string) {
  switch (reason) {
    case "NOT_DRAWN":
      return audience === "organizer"
        ? {
            title: "Draw names first",
            body: "Presentation mode reveals the draw one pair at a time, so the names need to be drawn before the show.",
          }
        : {
            title: "Names aren’t drawn yet",
            body: `Once ${organizer} draws names, the show opens on the day of the exchange.`,
          };
    case "NO_DATE":
      return audience === "organizer"
        ? {
            title: "Set a party date to present",
            body: "Presentation mode opens on the day of your exchange. Add the date with Edit on the group page.",
          }
        : {
            title: "No party date yet",
            body: `The show opens on the day of the exchange. ${organizer} hasn’t set a date yet.`,
          };
    case "BEFORE_EVENT_DAY":
      return {
        title: unlocksAt ? `Opens on ${formatEventDate(unlocksAt)}` : "Opens on the day",
        body:
          audience === "organizer"
            ? "Presentation mode opens on the day of the exchange, so nobody sees who gives to whom before then."
            : `Come back on the day: ${organizer} reveals who gives to whom on the big screen, and you can follow along here.`,
      };
  }
}

/**
 * Full screen, for a presentation that isn't open: names not drawn, no party
 * date, or before the event day. Says why and links back to the group page.
 */
export function LockedCard({
  group,
  reason,
  unlocksAt,
  audience,
}: {
  group: PresentationDTO["group"];
  reason: PresentationLockReason;
  unlocksAt: IsoDateTime | null;
  audience: Audience;
}) {
  const { title, body } = copy(reason, unlocksAt, audience, group.organizer.username);
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-bg">
      <main className="mx-auto flex min-h-full max-w-[480px] flex-col items-center justify-center gap-6 px-5 pt-[calc(var(--safe-top)+24px)] pb-[calc(var(--safe-bottom)+24px)] text-center">
        <GroupIcon icon={group.icon} sparkles className="size-30" />
        <div className="flex flex-col items-center gap-2">
          <p className="text-subhead text-ink-2">{group.name}</p>
          <h1 className="font-display text-display text-ink [text-wrap:balance]">{title}</h1>
          <p className="max-w-[36ch] text-body text-ink-2">{body}</p>
        </div>
        {reason === "NO_DATE" && audience === "organizer" ? (
          <ButtonLink href={`/groups/${group.id}`} size="lg" icon="calendar">
            Set the date on the group page
          </ButtonLink>
        ) : (
          <ButtonLink href={`/groups/${group.id}`} variant="secondary" size="lg">
            Back to the group
          </ButtonLink>
        )}
      </main>
    </div>
  );
}
