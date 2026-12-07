import Link from "next/link";
import { Icon } from "@/components/icon";
import { AvatarStack } from "@/components/ui/avatar";
import { MiniTag } from "@/components/gift-tag";
import { countdownLabel, formatShortDate, people } from "@/components/format";
import type { GroupSummaryDTO } from "@/features/groups/contract";

function statusLine(group: GroupSummaryDTO): string {
  if (group.status === "DRAWN") return "Names drawn";
  if (group.pendingCount === 0) return `${people(group.memberCount)} in · needs at least 3`;
  return `Waiting on ${people(group.pendingCount)}`;
}

/** One group on Home. The whole card is the link; an unseen reveal gets the cranberry tag and a worded cue. */
export function GroupCard({ group, now }: { group: GroupSummaryDTO; now: number }) {
  const countdown = group.eventAt ? countdownLabel(group.eventAt, now) : null;
  return (
    <li>
      <Link
        href={`/groups/${group.id}`}
        className="pressable flex min-h-[76px] items-center gap-3 rounded-card bg-surface px-4 py-3.5 shadow-[var(--shadow-card)] hover:bg-surface/80"
      >
        <MiniTag tone={group.hasUnseenReveal ? "gift" : "kraft"} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-headline text-ink">{group.name}</span>
          {group.hasUnseenReveal ? (
            <span className="inline-flex items-center gap-1 text-subhead font-semibold text-berry">
              <Icon name="gift" className="size-4 shrink-0" />
              Names are drawn. Open to see who you got
            </span>
          ) : (
            <span className="text-subhead text-ink-2">
              {statusLine(group)}
              {countdown ? ` · ${countdown}` : group.eventAt ? ` · ${formatShortDate(group.eventAt)}` : ""}
            </span>
          )}
          <span className="mt-1 flex items-center gap-2 text-footnote text-ink-2">
            <AvatarStack people={group.memberPreview} />
            {people(group.memberCount)}
            {group.isOwner ? " · You organize" : ""}
          </span>
        </div>
        <Icon name="chevron-right" className="size-5 shrink-0 text-ink-3" />
      </Link>
    </li>
  );
}
