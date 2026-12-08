import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Tech the Halls (IT): a laptop with a string of Christmas lights draped across its screen. */
export default function It(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="11" y="12" width="42" height="31" rx="3" fill={c.wrap} />
      <rect x="16" y="17" width="32" height="21" rx="1.5" fill={c.paper} />
      <path d="M6 45h52l-4 7H10Z" fill={c.wrap} />
      <path d="M11 17C19 31 45 31 53 17" stroke={c["ribbon-2"]} />
      <ellipse cx="19" cy="27.5" rx="3.4" ry="4.2" fill={c.ribbon} />
      <ellipse cx="32" cy="31" rx="3.4" ry="4.2" fill={c.foil} />
      <ellipse cx="45" cy="27.5" rx="3.4" ry="4.2" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
