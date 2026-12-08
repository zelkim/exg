import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Recruitment, "The Elf Scouts": a magnifying glass with a pointed elf hat,
 * bell at its drooping tip, seen through the lens.
 */
export default function Recruitment(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="-4.5" y="0" width="9" height="20" rx="3" transform="translate(41 41) rotate(-45)" fill={c.ribbon} />
      <circle cx="28" cy="28" r="20" fill={c.ribbon} />
      <circle cx="28" cy="28" r="15.5" fill={c.paper} />
      <path d="M18 35c0-11 6-19 15-19 4 0 7 3 7 7l-4.5-1c-3 1-4.5 6-4.5 13Z" fill={c.wrap} />
      <rect x="16" y="33" width="19" height="6" rx="3" fill={c.ribbon} />
      <circle cx="40" cy="25" r="3.2" fill={c.foil} />
    </GroupIconFrame>
  );
}
