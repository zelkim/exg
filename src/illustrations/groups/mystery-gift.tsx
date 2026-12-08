import { Sparkle } from "../_parts";
import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** The Mystery Gift: the icon for a group that has not picked one. */
export default function MysteryGift(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="13" y="30" width="38" height="24" rx="3" fill={c.wrap} />
      <rect x="9" y="21" width="46" height="11" rx="3" fill={c.wrap} />
      <path d="M27 21h10v33H27z" fill={c.ribbon} />
      <path d="M32 21C27 9 14 8 14 14c0 6 10 8 18 7ZM32 21c5-12 18-13 18-7 0 6-10 8-18 7Z" fill={c.ribbon} />
      <Sparkle x={54} y={10} r={4} />
    </GroupIconFrame>
  );
}
