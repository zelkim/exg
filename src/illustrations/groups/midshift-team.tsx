import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

const CANE = "M39 34V22a5 5 0 0 1 10 0v4";

/** The Merienda Merrymakers (Midshift Team): a mug of hot chocolate with a candy cane, under a half sun and a half (crescent) moon. */
export default function MidshiftTeam(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M6 19h3M8.5 9.5l2.5 2.5M8.5 28.5 11 26" />
      <path d="M23 7a12 12 0 0 0 0 24Z" fill={c.foil} />
      <path d="M27 7a12 12 0 0 1 0 24 15 15 0 0 0 0-24Z" fill={c.paper} />
      <path d="M44 37h4a8 8 0 0 1 0 16h-4v-5h4a3 3 0 0 0 0-6h-4Z" fill={c.wrap} />
      <path d="M14 34h30v19a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4Z" fill={c.wrap} />
      <ellipse cx="29" cy="34" rx="15" ry="4" fill={c.kraft} />
      <path d={CANE} strokeWidth={8} />
      <path d={CANE} stroke={c.paper} strokeWidth={3.5} />
      <path d={CANE} stroke={c.ribbon} strokeWidth={3.5} strokeLinecap="butt" strokeDasharray="3.5 3.5" />
    </GroupIconFrame>
  );
}
