import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

function gear(cx: number, cy: number, ro: number, ri: number, teeth: number): string {
  const n = (v: number) => Math.round(v * 100) / 100;
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2;
    for (const [r, da] of [
      [ri, -step * 0.38],
      [ro, -step * 0.2],
      [ro, step * 0.2],
      [ri, step * 0.38],
    ] as const) {
      pts.push(`${n(cx + r * Math.cos(a + da))} ${n(cy + r * Math.sin(a + da))}`);
    }
  }
  return `M${pts.join("L")}Z`;
}

/** The Workshop Crew: a big evergreen gear with a striped candy cane leaning on it. */
export default function Operations(props: GroupIconProps) {
  const cane = "M47 55V22a7 7 0 0 0-14 0";
  return (
    <GroupIconFrame {...props}>
      <path d={gear(27, 32, 21, 16, 8)} fill={c.wrap} />
      <circle cx="27" cy="32" r="6" fill={c.paper} />
      <path d={cane} strokeWidth={10} />
      <path d={cane} stroke={c.paper} strokeWidth={5} />
      <path d={cane} stroke={c.ribbon} strokeWidth={5} strokeLinecap="butt" strokeDasharray="3 3" />
    </GroupIconFrame>
  );
}
