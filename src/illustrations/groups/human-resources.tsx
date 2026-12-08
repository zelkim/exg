import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Human Resources, "Keepers of the Nice List": a clipboard holding the nice
 * list, two rows ticked off, with a cranberry heart at the foot of the page.
 */
export default function HumanResources(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="11" y="10" width="42" height="47" rx="4" fill={c.wrap} />
      <rect x="16" y="17" width="32" height="35" rx="2" fill={c.paper} />
      <rect x="24" y="6" width="16" height="9" rx="3" fill={c.ribbon} />
      <g strokeWidth={3}>
        <path d="M21 23.5l2.8 3 4.7-5.5M21 32l2.8 3 4.7-5.5" stroke={c["ribbon-2"]} />
        <path d="M32.5 24.5h10M32.5 33h10" stroke={c["wrap-2"]} />
      </g>
      <path d="M32 49.5c-5.5-3.5-8-5.8-8-8.5a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 2.7-2.5 5-8 8.5Z" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
