import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Training, "Reindeer Flight School": a reindeer head with antlers and a red
 * nose, wearing aviator goggles.
 */
export default function Training(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M26 22 22 14l-4-6M22 14l-6 2M38 22l4-8 4-6M42 14l6 2" strokeWidth={3.5} />
      <path d="M21 27c-4-3-8-3-10-1 2 3 6 4 10 4ZM43 27c4-3 8-3 10-1-2 3-6 4-10 4Z" fill={c.kraft} />
      <path d="M20 30c0-6 5-10 12-10s12 4 12 10l-3 18c-1 5-5 8-9 8s-8-3-9-8Z" fill={c.kraft} />
      <rect x="14" y="28.5" width="36" height="6" rx="2" fill={c.wrap} />
      <circle cx="25.5" cy="31.5" r="7" fill={c.foil} />
      <circle cx="38.5" cy="31.5" r="7" fill={c.foil} />
      <circle cx="25.5" cy="31.5" r="3.8" fill={c.paper} />
      <circle cx="38.5" cy="31.5" r="3.8" fill={c.paper} />
      <circle cx="32" cy="50" r="4.5" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
