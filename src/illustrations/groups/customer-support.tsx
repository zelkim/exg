import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** The Ho-Ho-Hotline: a support headset with a microphone, wearing a Santa hat. */
export default function CustomerSupport(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M13 40V36a19 19 0 0 1 38 0v4" strokeWidth={4} />
      <path d="M16 22C20 8 38 4 46 12c4 4 6 9 7 14" fill={c.ribbon} />
      <circle cx="53" cy="28" r="4" fill={c.paper} />
      <rect x="14" y="19" width="36" height="8" rx="4" fill={c.paper} />
      <path d="M15 48c0 6 6 8 14 8" />
      <rect x="28" y="53" width="9" height="6" rx="3" fill={c.ribbon} />
      <rect x="8" y="35" width="11" height="17" rx="5" fill={c.wrap} />
      <rect x="45" y="35" width="11" height="17" rx="5" fill={c.wrap} />
    </GroupIconFrame>
  );
}
