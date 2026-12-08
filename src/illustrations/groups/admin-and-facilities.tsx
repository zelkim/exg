import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Admin and Facilities, "Keepers of the Lights": one big Christmas light
 * bulb with a wrench crossed behind it.
 */
export default function AdminAndFacilities(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path
        transform="translate(33 35) rotate(-45)"
        d="M-21-3H11.13A7.5 7.5 0 0 1 25.07-2.5H20v5h5.07A7.5 7.5 0 0 1 11.13 3H-21a3 3 0 0 1 0-6Z"
        fill={c.wrap}
      />
      <g transform="translate(-2.5 0)">
      <path d="M32 7C22 19 20 28 22 35c1 4 4 6 5 6h10c1 0 4-2 5-6 2-7 0-16-10-28Z" fill={c.ribbon} />
      <path d="M27 20c-2 4-2 8-1.5 11" stroke={c.paper} strokeWidth={3} />
      <rect x="26" y="41" width="12" height="11" rx="2" fill={c.foil} />
      <path d="M26 46.5h12" />
      </g>
    </GroupIconFrame>
  );
}
