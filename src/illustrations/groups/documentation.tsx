import { Bow, Sparkle } from "../_parts";
import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** The Snapshot Elves (Documentation): a green camera with a cranberry bow tied on top and a foil sparkle for the flash. */
export default function Documentation(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <Bow x={32} y={22} s={0.2} line={2.5} />
      <rect x="7" y="22" width="50" height="32" rx="5" fill={c.wrap} />
      <circle cx="32" cy="38" r="10" fill={c.paper} />
      <circle cx="32" cy="38" r="4.5" fill={c.ribbon} stroke={c["ribbon-2"]} />
      <Sparkle x={51} y={12} r={5} />
    </GroupIconFrame>
  );
}
