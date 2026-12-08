import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Santa's Helpers (volunteer groups and NGOs): a knitted mitten with a heart on its palm. */
export default function VolunteerGroupsAndNgos(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <g transform="translate(4 0)">
        <path
          d="M22 45 20 35C12 34 8 28 10.5 23 13 18 18 19 20 22v-4C20 10 26 6 33 6s13 5 13 13v26Z"
          fill={c.ribbon}
        />
        <rect x="17" y="43" width="32" height="13" rx="3" fill={c.wrap} />
        <path d="M25 47v5M33 47v5M41 47v5" />
        <path d="M33 34c-9-6-8-15-3-15 2 0 3 1.5 3 3 0-1.5 1-3 3-3 5 0 6 9-3 15Z" fill={c.paper} />
      </g>
    </GroupIconFrame>
  );
}
