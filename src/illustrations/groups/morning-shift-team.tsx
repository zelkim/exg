import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Bibingka at Sunrise (Morning Shift Team): a big rising sun behind a round bibingka on a banana leaf. */
export default function MorningShiftTeam(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M32 6v4M18 10l2 3.5M46 10l-2 3.5M10 18l3 3M54 18l-3 3" />
      <path d="M8 40a24 24 0 0 1 48 0Z" fill={c.foil} />
      <path d="M5 50Q32 37 59 50 32 63 5 50Z" fill={c.wrap} />
      <path d="M17 42v6c0 3.5 7 6 15 6s15-2.5 15-6v-6Z" fill={c.paper} />
      <ellipse cx="32" cy="42" rx="15" ry="5.5" fill={c.kraft} />
    </GroupIconFrame>
  );
}
