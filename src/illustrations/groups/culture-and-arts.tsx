import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

const MASK = "M-13-13c8-3.5 18-3.5 26 0 1 15-5 28-13 28S-14 2-13-13Z";

/**
 * Culture and Arts, "The Nutcracker Troupe": the comedy and tragedy theatre
 * masks, overlapping, with a holly sprig at their lower left.
 */
export default function CultureAndArts(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <g transform="translate(23 26) rotate(-14)">
        <path d={MASK} fill={c.wrap} />
        <path d="M-9-3-3-5M9-3 3-5M-6 9c4-4 8-4 12 0" strokeWidth={3} />
      </g>
      <g transform="translate(41 38) rotate(12)">
        <path d={MASK} fill={c.ribbon} />
        <path d="M-9-4q3-3 6 0M3-4q3-3 6 0M-6 5c3 5 9 5 12 0" strokeWidth={3} />
      </g>
      <path d="M20 49c-6-5-13-3-14 0 5 4 11 4 14 0Z" fill={c.wrap} />
      <path d="M20 49c-1-7 3-11 7-12 2 5 0 10-7 12Z" fill={c.wrap} />
      <circle cx="21" cy="52" r="3.5" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
