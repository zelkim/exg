import type { ReactNode } from "react";
import { c } from "./theme";

// Shared drawing pieces for the spot illustrations. All coordinates are in
// the caller's viewBox; line weight is inherited from IlloFrame unless noted.

/** A small four-point foil sparkle. */
export function Sparkle({ x, y, r = 5, fill = c.foil }: { x: number; y: number; r?: number; fill?: string }) {
  const k = r * 0.25;
  return (
    <path
      d={`M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`}
      fill={fill}
      stroke="none"
    />
  );
}

/**
 * A two-loop bow with tails, knot centred on (x, y). `s` = 1 is the reveal
 * size (about 150 units across); line weight is kept constant when scaled.
 */
export function Bow({ x, y, s = 1, line = 3 }: { x: number; y: number; s?: number; line?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeWidth={line / s}>
      <path d="M-6 6-30 52l11-2 4 10 20-50ZM6 6l24 46-11-2-4 10-20-50Z" fill={c["ribbon-2"]} />
      <path d="M-4 0C-24-36-66-44-74-22c-6 18 28 32 70 22Z" fill={c.ribbon} />
      <path d="M4 0c20-36 62-44 70-22 6 18-28 32-70 22Z" fill={c.ribbon} />
      <path d="M-14-8c-14-11-32-15-44-12M14-8c14-11 32-15 44-12" stroke={c["ribbon-2"]} strokeWidth={(line * 0.8) / s} />
      <rect x="-15" y="-13" width="30" height="26" rx="9" fill={c.ribbon} />
    </g>
  );
}

/**
 * A gift tag whose string hole sits at (x, y). Unturned, the tag runs to the
 * right of the hole; `angle` turns it about the hole (90 hangs it straight
 * down). Children are drawn in the tag's own frame: hole at 0,0, the body
 * spanning x from -inset to w - inset and y from -h/2 to h/2.
 */
export function Tag({
  x,
  y,
  w,
  h,
  angle = 0,
  fill = c.kraft,
  grommet = true,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  angle?: number;
  fill?: string;
  grommet?: boolean;
  children?: ReactNode;
}) {
  const notch = h * 0.23;
  const inset = h * 0.21;
  const r = h * 0.08;
  const hr = h * 0.068;
  const x0 = -inset;
  const x1 = w - inset;
  const t = -h / 2;
  const n = (v: number) => Math.round(v * 100) / 100;
  const d =
    `M${n(x0 + notch)} ${n(t)}H${n(x1 - r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}V${n(-t - r)}` +
    `a${n(r)} ${n(r)} 0 0 1-${n(r)} ${n(r)}H${n(x0 + notch)}L${n(x0)} ${n(-t - notch)}V${n(t + notch)}Z` +
    `M${n(hr)} 0a${n(hr)} ${n(hr)} 0 1 0-${n(hr * 2)} 0 ${n(hr)} ${n(hr)} 0 1 0 ${n(hr * 2)} 0Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d={d} fill={fill} fillRule="evenodd" />
      {grommet && <circle r={n(hr + h * 0.055)} stroke={c.foil} strokeWidth={Math.max(1.5, h * 0.03)} />}
      {children}
    </g>
  );
}

/** A round foil stamp with a check, as pressed into a tag. */
export function CheckStamp({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g stroke={c.foil}>
      <circle cx={x} cy={y} r={r} strokeWidth={2} />
      <circle cx={x} cy={y} r={r * 0.8} strokeWidth={1} strokeDasharray="1.5 2.5" />
      <path
        d={`M${x - r * 0.42} ${y + r * 0.02}l${r * 0.3} ${r * 0.3} ${r * 0.55}-${r * 0.6}`}
        strokeWidth={2.5}
      />
    </g>
  );
}
