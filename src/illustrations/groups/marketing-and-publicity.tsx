import { Bow } from "../_parts";
import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Marketing and Publicity, "The Carol Callers": a tilted hand bell with a
 * wooden handle, a cranberry bow where the handle meets the bell, and sound
 * lines ringing out to each side.
 */
export default function MarketingAndPublicity(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <g transform="rotate(-14 32 34)">
        <rect x="28" y="6" width="8" height="14" rx="4" fill={c.kraft} />
        <circle cx="32" cy="51" r="4.5" fill={c.foil} />
        <path d="M32 19c-9 0-13 7-13 16l-1 8-5 5h38l-5-5-1-8c0-9-4-16-13-16Z" fill={c.wrap} />
        <Bow x={32} y={21} s={0.16} line={2.5} />
      </g>
      <path d="M9 24c-3 5-3 11 0 16M53 22c4 5 4 12 1 17" />
    </GroupIconFrame>
  );
}
