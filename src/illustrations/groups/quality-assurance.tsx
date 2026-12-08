import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Checking It Twice: a clipboard with two bold check marks and a holly sprig on the clip. */
export default function QualityAssurance(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="12" y="11" width="40" height="47" rx="4" fill={c.ribbon} />
      <rect x="17" y="18" width="30" height="35" rx="2" fill={c.paper} />
      <g stroke={c["wrap-2"]} strokeWidth={4}>
        <path d="M22 28l4 4 7-8M38 29h4" />
        <path d="M22 43l4 4 7-8M38 44h4" />
      </g>
      <rect x="24" y="8" width="16" height="8" rx="3" fill={c.foil} />
      <path d="M32 12C28 4 20 4 16 8c4 5 11 6 16 4Z" fill={c.wrap} />
      <path d="M32 12c4-8 12-8 16-4-4 5-11 6-16 4Z" fill={c.wrap} />
      <circle cx="32" cy="12" r="3" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
