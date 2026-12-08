import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Workforce Management, "The Sleigh Schedulers": a calendar page with a gold
 * sleigh bell hanging over its corner.
 */
export default function WorkforceManagement(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="9" y="13" width="40" height="40" rx="4" fill={c.paper} />
      <path d="M13 13h32a4 4 0 0 1 4 4v7H9v-7a4 4 0 0 1 4-4Z" fill={c.ribbon} />
      <path d="M19 9v8M39 9v8" strokeWidth={3.5} />
      <path d="M16 32h0M24 32h0M32 32h0M16 40h0M24 40h0M32 40h0M16 46h0" stroke={c["wrap-2"]} strokeWidth={4} />
      <circle cx="45" cy="34.5" r="3" />
      <circle cx="45" cy="46" r="9.5" fill={c.foil} />
      <path d="M39 47h12" />
      <circle cx="45" cy="51.2" r="1.6" fill={c.line} stroke="none" />
    </GroupIconFrame>
  );
}
