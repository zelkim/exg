import { groupIconArt } from "@/illustrations/groups";
import { DEFAULT_GROUP_ICON } from "@/illustrations/groups/manifest";

type Ground = "none" | "soft" | "selected";

/** A four-point foil sparkle, as the spot illustrations draw them. */
function Sparkle({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 10 10" className={`absolute ${className}`}>
      <path d="M5 0Q6 4 10 5Q6 6 5 10Q4 6 0 5Q4 4 5 0Z" fill="var(--ill-foil, #C49A3A)" />
    </svg>
  );
}

/**
 * A group's icon, drawn bare like the other spot illustrations: no tile, just
 * the artwork standing on a soft ground shadow. Size it with className (e.g.
 * "size-12"). Decorative: the group's name is always shown beside it.
 *
 * - `ground`: "soft" (default) is the shadow; "selected" turns it evergreen
 *   for the picker; "none" leaves it out.
 * - `sparkles`: two foil sparkles, for the icon as a screen's hero only.
 * - `dot`: a cranberry dot on the corner, e.g. a reveal waiting to be watched.
 */
export function GroupIcon({
  icon,
  ground = "soft",
  sparkles = false,
  dot = false,
  className = "",
}: {
  icon: string;
  ground?: Ground;
  sparkles?: boolean;
  dot?: boolean;
  className?: string;
}) {
  const Art = groupIconArt[icon] ?? groupIconArt[DEFAULT_GROUP_ICON];
  return (
    <span aria-hidden className={`relative inline-block shrink-0 ${className}`}>
      {ground !== "none" ? (
        <span
          className={`absolute left-1/2 -translate-x-1/2 rounded-[50%] ${
            ground === "selected"
              ? "bottom-[1%] h-[10%] w-[76%] bg-[var(--ill-wrap)]"
              : "bottom-[3%] h-[7%] w-[68%] bg-[var(--ill-shadow)]"
          }`}
        />
      ) : null}
      <Art className="relative block size-full" />
      {sparkles ? (
        <>
          <Sparkle className="top-[6%] -left-[10%] size-[11%]" />
          <Sparkle className="top-[34%] -right-[7%] size-[7%]" />
        </>
      ) : null}
      {dot ? (
        <span className="absolute top-0 right-0 size-[22%] min-h-2.5 min-w-2.5 rounded-full bg-berry ring-2 ring-surface" />
      ) : null}
    </span>
  );
}
