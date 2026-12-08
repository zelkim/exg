import { Bow } from "../_parts";
import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Legal and Compliance, "Naughty or Nice Court": a judge's gavel wrapped like
 * a present (ribbon band and bow on its head), over its sound block.
 */
export default function LegalAndCompliance(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="8" y="48" width="34" height="8" rx="3" fill={c.kraft} />
      <g transform="translate(35 27) rotate(-35)">
        <rect x="-3.5" y="7" width="7" height="27" rx="2.5" fill={c.kraft} />
        <rect x="-16" y="-8" width="32" height="16" rx="4" fill={c.wrap} />
        <rect x="-3.5" y="-8" width="7" height="16" fill={c.ribbon} />
      </g>
      <Bow x={29.5} y={18.5} s={0.16} line={2.5} />
    </GroupIconFrame>
  );
}
