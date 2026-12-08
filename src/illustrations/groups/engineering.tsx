import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

const CANE = "M0 26V-14a9 9 0 0 0-18 0v5";

/** The Tinker Elves (Engineering): a wrench crossed with a candy cane. */
export default function Engineering(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path
        transform="translate(32 33) rotate(45)"
        d="M-4.5 22V-6.9A10.5 10.5 0 0 1-3.5-26.9V-16h7v-10.9A10.5 10.5 0 0 1 4.5-6.9V22a4.5 4.5 0 0 1-9 0Z"
        fill={c.wrap}
      />
      <g transform="translate(34 31) rotate(-40)">
        <path d={CANE} strokeWidth={10} />
        <path d={CANE} stroke={c.paper} strokeWidth={5} />
        <path d={CANE} stroke={c.ribbon} strokeWidth={5} strokeLinecap="butt" strokeDasharray="4.5 4.5" />
      </g>
    </GroupIconFrame>
  );
}
