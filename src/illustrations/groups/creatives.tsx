import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

function star(cx: number, cy: number, R: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const d = i % 2 ? r : R;
    pts.push(`${Math.round((cx + d * Math.cos(a)) * 100) / 100} ${Math.round((cy + d * Math.sin(a)) * 100) / 100}`);
  }
  return `M${pts.join("L")}Z`;
}

/**
 * Creatives, "The Glitter and Glue Crew": a pair of scissors reaching for
 * the point of a cut-paper parol star.
 */
export default function Creatives(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d={star(42.5, 19.5, 13.5, 6)} fill={c.ribbon} />
      <g transform="translate(25 40) rotate(-45)">
        <path d="M-6 3 14-8q3-.5 1.5 3L-3 8Z" fill={c.paper} />
        <path d="M-6-3 14 8q3 .5 1.5-3L-3-8Z" fill={c.paper} />
        <path d="M-9-14.5a7 7 0 1 0 0.01 0ZM-9-10a2.5 2.5 0 1 1-0.01 0Z" fill={c.wrap} fillRule="evenodd" />
        <path d="M-9 .5a7 7 0 1 0 0.01 0ZM-9 5a2.5 2.5 0 1 1-0.01 0Z" fill={c.wrap} fillRule="evenodd" />
        <circle r="2" fill={c.foil} />
      </g>
    </GroupIconFrame>
  );
}
