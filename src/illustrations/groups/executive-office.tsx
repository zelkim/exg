import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Executive Office, "The North Pole Suite": a briefcase with a Santa hat
 * slung over its top corner.
 */
export default function ExecutiveOffice(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M25 24v-5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5" strokeWidth={3.5} />
      <rect x="8" y="24" width="48" height="30" rx="4" fill={c.wrap} />
      <path d="M8 37h48" />
      <rect x="28" y="33" width="8" height="8" rx="1.5" fill={c.foil} />
      <g transform="translate(14 23) rotate(-25)">
        <path d="M-9-2C-8-12 0-18 10-15c3 1 4 4 4 8L8-9c0 3 0 5 1 7Z" fill={c.ribbon} />
        <rect x="-11" y="-3" width="22" height="6" rx="3" fill={c.paper} />
        <circle cx="14" cy="-6" r="3" fill={c.paper} />
      </g>
    </GroupIconFrame>
  );
}
