import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

function Stocking({ x, y, fill, cuff }: { x: number; y: number; fill: string; cuff: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 6v21c0 6 4 9 9 8l5-1c4-1 4-8-1-8h-3V6Z" fill={fill} />
      <rect x="-1.5" y="0" width="13" height="7" rx="2" fill={cuff} />
    </g>
  );
}

/**
 * Stockings by the Door (Housemates, roommates and dormmates): three
 * Christmas stockings, evergreen, cranberry and white, hung on one line.
 */
export default function Housemates(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M6 10c10 3 42 3 52 0" />
      <path d="M46 12v3M30 13v6M14 12v4" />
      <Stocking x={41} y={15} fill={c.paper} cuff={c.wrap} />
      <Stocking x={25} y={19} fill={c.ribbon} cuff={c.paper} />
      <Stocking x={9} y={16} fill={c.wrap} cuff={c.paper} />
    </GroupIconFrame>
  );
}
