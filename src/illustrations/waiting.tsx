import { IlloFrame, type IllustrationProps } from "./_frame";
import { CheckStamp, Tag } from "./_parts";
import { c } from "./theme";

// A string sagging across the frame: y on the line at a given x.
const sag = (x: number) => {
  const t = x / 480;
  return 112 + 2 * t * (1 - t) * 48;
};

const tags = [
  { x: 80, angle: 86, stamped: true },
  { x: 160, angle: 93, stamped: true },
  { x: 240, angle: 88, stamped: false },
  { x: 320, angle: 92, stamped: false },
];

/** A wooden peg clipped onto the line at x. */
function Peg({ x }: { x: number }) {
  const y = sag(x);
  return (
    <g>
      <rect x={x - 5} y={y - 14} width="10" height="32" rx="3" fill={c.wrap} />
      <path d={`M${x} ${y - 10}v24`} stroke={c["wrap-2"]} strokeWidth="1.5" />
      <circle cx={x} cy={y} r="2.5" fill={c.foil} stroke="none" />
    </g>
  );
}

/**
 * Tags pegged on a line: the first two have a foil check, the next two are
 * still blank, and the last peg holds nothing yet. Everything sits in the
 * middle band (y 100 to 280) so a crop to a short strip keeps it all.
 */
export function Waiting(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 480 360" {...props}>
      <path d="M-4 110Q240 160 484 110" strokeWidth="2.5" />
      {tags.map(({ x, angle, stamped }) => (
        <Tag key={x} x={x} y={sag(x) + 22} w={128} h={70} angle={angle} grommet={false}>
          {stamped && (
            <g transform={`rotate(${-angle - 10} 66 0)`}>
              <CheckStamp x={66} y={0} r={18} />
            </g>
          )}
        </Tag>
      ))}
      {[...tags.map((t) => t.x), 400].map((x) => (
        <Peg key={x} x={x} />
      ))}
    </IlloFrame>
  );
}
