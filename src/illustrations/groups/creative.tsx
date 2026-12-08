import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

function Bauble({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <>
      <rect x={x - 2.5} y={y - 9} width="5" height="4" rx="1" fill={c.foil} />
      <circle cx={x} cy={y} r="5.5" fill={fill} />
    </>
  );
}

/** The Gift Wrap Studio (Creative): a painter's palette whose paint blobs are baubles. */
export default function Creative(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path
        d="M32 9c15 0 26 10 26 23 0 12-9 20-19 20-5 0-5-6-10-6s-7 9-15 5C8 47 6 40 6 32 6 19 17 9 32 9Zm-11 31a4.5 4.5 0 1 0 0 .1Z"
        fill={c.wrap}
        fillRule="evenodd"
      />
      <Bauble x={20} y={26} fill={c.ribbon} />
      <Bauble x={33} y={21} fill={c.foil} />
      <Bauble x={46} y={27} fill={c.ribbon} />
      <Bauble x={44} y={42} fill={c.paper} />
    </GroupIconFrame>
  );
}
