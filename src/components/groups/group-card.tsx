import Link from "next/link";
import { Icon } from "@/components/icon";
import { AvatarStack } from "@/components/ui/avatar";
import { GroupIcon } from "@/components/groups/group-icon";
import { daysUntil, formatShortDate, people } from "@/components/format";
import { MIN_MEMBERS, readyToDraw, type GroupSummaryDTO } from "@/features/groups/contract";

function statusLine(group: GroupSummaryDTO): string {
  if (group.status === "DRAWN") return "Names drawn";
  if (readyToDraw(group.memberCount, group.pendingCount)) {
    return group.isOwner ? "Everyone’s in. Time to draw!" : "Everyone’s in. Waiting for the draw";
  }
  if (group.pendingCount > 0) return `Waiting on ${people(group.pendingCount)}`;
  const needed = MIN_MEMBERS - group.memberCount;
  return `Needs ${needed} more ${needed === 1 ? "person" : "people"}`;
}

/**
 * The right-hand column, balancing the icon on the left: days to go as a big
 * number, "Today", the date once it has passed, or a chevron with no date.
 */
function Countdown({ eventAt, now }: { eventAt: string | null; now: number }) {
  if (!eventAt) return <Icon name="chevron-right" className="size-5 shrink-0 self-center text-ink-3" />;
  const days = daysUntil(eventAt, now);
  if (days < 0) return <span className="shrink-0 self-center text-footnote text-ink-2">{formatShortDate(eventAt)}</span>;
  if (days === 0) return <span className="shrink-0 self-center font-display text-headline text-berry">Today</span>;
  return (
    <span className="flex w-11 shrink-0 flex-col items-center self-center leading-none">
      <span className="font-display text-title text-ink tabular-nums">{days}</span>
      <span className="mt-0.5 text-caption text-ink-2">{days === 1 ? "day" : "days"}</span>
    </span>
  );
}

/**
 * One group on Home. The whole card is the link. Top: icon, name and status,
 * and the countdown. Bottom, under a hairline: who is in, and your role.
 * An unseen reveal puts a cranberry dot on the icon and says so in the status.
 */
export function GroupCard({ group, now }: { group: GroupSummaryDTO; now: number }) {
  const days = group.eventAt ? daysUntil(group.eventAt, now) : null;
  const when =
    group.eventAt && days !== null
      ? days < 0
        ? `opened ${formatShortDate(group.eventAt)}`
        : days === 0
          ? "opens today"
          : `opens in ${days} ${days === 1 ? "day" : "days"}`
      : null;
  return (
    <li>
      <Link
        href={`/groups/${group.id}`}
        aria-label={[group.name, group.hasUnseenReveal ? "names drawn, open to see who you got" : statusLine(group), when]
          .filter(Boolean)
          .join(", ")}
        className="pressable flex flex-col rounded-card bg-surface shadow-[var(--shadow-card)] hover:bg-surface/80"
      >
        <div className="flex items-center gap-3.5 px-4 pt-4 pb-3.5">
          <GroupIcon icon={group.icon} dot={group.hasUnseenReveal} className="size-14" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-headline text-ink">{group.name}</span>
            {group.hasUnseenReveal ? (
              <span className="flex items-center gap-1 text-subhead font-semibold text-berry">
                <Icon name="gift" className="size-4 shrink-0" />
                <span className="truncate">See who you got</span>
              </span>
            ) : (
              <span className="truncate text-subhead text-ink-2">{statusLine(group)}</span>
            )}
          </div>
          <Countdown eventAt={group.eventAt} now={now} />
        </div>
        <div className="flex min-h-11 items-center gap-2 border-t border-separator px-4 py-2 text-footnote text-ink-2">
          <AvatarStack people={group.memberPreview} />
          <span className="truncate">{people(group.memberCount)}</span>
          {group.isOwner ? (
            <span className="ml-auto shrink-0 rounded-full bg-fill px-2.5 py-0.5 text-caption text-ink-2">
              You organize
            </span>
          ) : null}
        </div>
      </Link>
    </li>
  );
}
