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
 * Academics, "Top of the Tree": three books stacked smallest on top into a
 * Christmas tree shape, with a foil star on the top book.
 */
export default function Academics(props: GroupIconProps) {
  const books = [
    { x: 9, y: 45, w: 46, fill: c.wrap },
    { x: 15, y: 34, w: 34, fill: c.ribbon },
    { x: 21, y: 23, w: 22, fill: c.wrap },
  ];
  return (
    <GroupIconFrame {...props}>
      {books.map((b) => (
        <g key={b.y}>
          <rect x={b.x} y={b.y} width={b.w} height={11} rx={2.5} fill={b.fill} />
          <rect x={b.x + b.w - 9} y={b.y + 3} width={9} height={5} fill={c.paper} />
        </g>
      ))}
      <path d={star(32, 13, 10, 4.5)} fill={c.foil} />
    </GroupIconFrame>
  );
}
