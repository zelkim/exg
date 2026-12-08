import { Icon } from "@/components/icon";
import { countdownLabel, formatEventDate, formatPesos } from "@/components/format";
import type { IsoDateTime, Pesos } from "@/features/shared/types";

/** Date (with countdown) and budget as small foil-stamped facts. Renders nothing when neither is set. */
export function GroupMeta({
  eventAt,
  budget,
  now,
  className = "",
}: {
  eventAt: IsoDateTime | null;
  budget: Pesos | null;
  now: number;
  className?: string;
}) {
  if (!eventAt && budget == null) return null;
  const countdown = eventAt ? countdownLabel(eventAt, now) : null;
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} aria-label="Group details">
      {eventAt ? (
        <li className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-surface px-3 text-subhead text-ink shadow-[var(--shadow-card)] ring-1 ring-separator">
          <Icon name="calendar" className="size-4 text-foil" />
          <span>
            {formatEventDate(eventAt)}
            {countdown ? <span className="text-ink-2"> · {countdown}</span> : null}
          </span>
        </li>
      ) : null}
      {budget != null ? (
        <li className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-surface px-3 text-subhead text-ink shadow-[var(--shadow-card)] ring-1 ring-separator">
          <Icon name="peso" className="size-4 text-foil" />
          <span>
            <span className="sr-only">Budget </span>
            {formatPesos(budget)} budget
          </span>
        </li>
      ) : null}
    </ul>
  );
}
