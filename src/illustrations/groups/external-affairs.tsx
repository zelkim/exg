import { Sparkle } from "../_parts";
import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * The Ninong and Ninang Hunters (External Affairs / Sponsorships): a green
 * mitten and a cranberry mitten meeting in a high five, with a foil sparkle.
 */
export default function ExternalAffairs(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <g transform="rotate(14 20 54)">
        <path d="M12 46c-6 0-8-9-3-13 2-1 3 1 3 3" fill={c.wrap} />
        <path d="M12 48V27a8 8 0 0 1 16 0v21Z" fill={c.wrap} />
        <rect x="10" y="47" width="20" height="8" rx="2" fill={c.paper} />
      </g>
      <g transform="rotate(-14 44 54)">
        <path d="M52 46c6 0 8-9 3-13-2-1-3 1-3 3" fill={c.ribbon} />
        <path d="M52 48V27a8 8 0 0 0-16 0v21Z" fill={c.ribbon} />
        <rect x="34" y="47" width="20" height="8" rx="2" fill={c.paper} />
      </g>
      <Sparkle x={32} y={10} r={5} />
    </GroupIconFrame>
  );
}
