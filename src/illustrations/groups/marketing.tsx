import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

function Bell({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <circle cy="8" r="2.5" fill={c.line} />
      <path d="M-7 6C-7 -1-5-7 0-7S7-1 7 6Z" fill={c.foil} />
    </g>
  );
}

/** Jingle All the Way: a cranberry megaphone with two jingle bells ringing out of it. */
export default function Marketing(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M17 38l4 13h6l-2-13" fill={c.ribbon} />
      <path d="M8 26h10l20-13v38L18 38H8Z" fill={c.ribbon} />
      <rect x="35" y="11" width="6" height="42" rx="3" fill={c.wrap} />
      <Bell x={50} y={22} angle={20} />
      <Bell x={51} y={42} angle={-15} />
    </GroupIconFrame>
  );
}
