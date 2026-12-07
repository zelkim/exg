import type { CSSProperties } from "react";
import { IlloFrame, type IllustrationProps } from "./_frame";
import { Sparkle } from "./_parts";
import { c } from "./theme";

// Tag geometry, unrotated, in viewBox units. The resting pose rotates it
// about its centre; the animation pivots it about the string hole.
const T = { x: 230, y: 204, w: 150, h: 96, notch: 22, r: 8, rotate: 6 };
const hole = { x: T.x + 20, y: T.y + T.h / 2, r: 6.5 };
const centre = { x: T.x + T.w / 2, y: T.y + T.h / 2 };

function turn(x: number, y: number) {
  const a = (T.rotate * Math.PI) / 180;
  const dx = x - centre.x;
  const dy = y - centre.y;
  return { x: centre.x + dx * Math.cos(a) - dy * Math.sin(a), y: centre.y + dx * Math.sin(a) + dy * Math.cos(a) };
}

// Bounding box of the rotated tag (what `transform-box: fill-box` measures):
// the four notch points plus the two rounded right corners.
const extremes = [
  turn(T.x, T.y + T.notch),
  turn(T.x, T.y + T.h - T.notch),
  turn(T.x + T.notch, T.y),
  turn(T.x + T.notch, T.y + T.h),
];
const arcs = [turn(T.x + T.w - T.r, T.y + T.r), turn(T.x + T.w - T.r, T.y + T.h - T.r)];
const bx = [...extremes.map((p) => p.x), ...arcs.flatMap((p) => [p.x - T.r, p.x + T.r])];
const by = [...extremes.map((p) => p.y), ...arcs.flatMap((p) => [p.y - T.r, p.y + T.r])];
const box = { x0: Math.min(...bx), x1: Math.max(...bx), y0: Math.min(...by), y1: Math.max(...by) };
const pivot = turn(hole.x, hole.y);
const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Where the UI sets the recipient's name, in viewBox units (0 0 400 400).
 * `rotate` is degrees clockwise about the rectangle's own centre, so an HTML
 * overlay can use the same box with `transform: rotate(...)` and the default
 * origin. `tag` is the whole tag; `text` is the clear area inside it (it
 * skips the hole). `hole` is the string hole in viewBox units and `origin`
 * the same point as a fraction of the tag part's box, for motion's
 * `originX` / `originY`.
 */
export const revealGiftLayout = {
  tag: { x: T.x, y: T.y, width: T.w, height: T.h, rotate: T.rotate },
  text: { x: T.x + 40, y: T.y + 12, width: T.w - 52, height: T.h - 24, rotate: T.rotate },
  hole: { x: round(pivot.x), y: round(pivot.y) },
  origin: {
    x: round((pivot.x - box.x0) / (box.x1 - box.x0)),
    y: round((pivot.y - box.y0) / (box.y1 - box.y0)),
  },
} as const;

const part: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };
const tagPart: CSSProperties = {
  transformBox: "fill-box",
  transformOrigin: `${revealGiftLayout.origin.x * 100}% ${revealGiftLayout.origin.y * 100}%`,
};

const tagPath =
  `M${T.x + T.notch} ${T.y}H${T.x + T.w - T.r}a${T.r} ${T.r} 0 0 1 ${T.r} ${T.r}` +
  `V${T.y + T.h - T.r}a${T.r} ${T.r} 0 0 1-${T.r} ${T.r}H${T.x + T.notch}` +
  `L${T.x} ${T.y + T.h - T.notch}V${T.y + T.notch}Z` +
  `M${hole.x + hole.r} ${hole.y}a${hole.r} ${hole.r} 0 1 0-${hole.r * 2} 0 ${hole.r} ${hole.r} 0 1 0 ${hole.r * 2} 0Z`;

/**
 * The wrapped gift for the reveal. Parts, back to front, each a
 * `<g data-part>`: shadow, box, ribbon-vertical, ribbon-horizontal, lid, bow,
 * tag-string, tag. The bow part also carries the strip of ribbon that lies
 * across the lid, so lifting the bow clears the lid. The box carries its own
 * open top (hidden under the lid at rest), and both ribbons run under the
 * lid, so nothing leaves a gap when a part moves.
 */
export function RevealGift(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 400 400" {...props}>
      <g data-part="shadow" style={part}>
        <ellipse cx="200" cy="350" rx="150" ry="11" fill={c.shadow} stroke="none" />
      </g>

      <g data-part="box" style={part}>
        <path d="M98 188 112 170h176l14 18Z" fill={c["wrap-2"]} />
        <rect x="96" y="186" width="208" height="160" rx="4" fill={c.wrap} />
        <path d="M98 197h204" stroke={c["wrap-2"]} strokeWidth="4" />
        <Sparkle x={128} y={224} />
        <Sparkle x={152} y={312} r={4} />
        <Sparkle x={124} y={296} r={3} />
        <Sparkle x={272} y={318} r={4} />
        <Sparkle x={160} y={218} r={3} />
      </g>

      <g data-part="ribbon-vertical" style={part}>
        <rect x="184" y="174" width="32" height="172" fill={c.ribbon} />
        <path d="M193 182v158" stroke={c["ribbon-2"]} strokeWidth="2" />
      </g>

      <g data-part="ribbon-horizontal" style={part}>
        <rect x="96" y="248" width="208" height="30" fill={c.ribbon} />
        <path d="M102 257h196" stroke={c["ribbon-2"]} strokeWidth="2" />
      </g>

      <g data-part="lid" style={part}>
        <rect x="84" y="146" width="232" height="50" rx="5" fill={c.wrap} />
        <path d="M87 185h226" stroke={c["wrap-2"]} strokeWidth="4" />
        <Sparkle x={112} y={165} r={4} />
        <Sparkle x={148} y={172} r={3} />
        <Sparkle x={290} y={166} r={4} />
      </g>

      <g data-part="bow" style={part}>
        <rect x="184" y="146" width="32" height="50" fill={c.ribbon} />
        <path d="M193 152v38" stroke={c["ribbon-2"]} strokeWidth="2" />
        <path d="M194 144 170 190l11-2 4 10 20-50Z" fill={c["ribbon-2"]} />
        <path d="M206 144l24 46-11-2-4 10-20-50Z" fill={c["ribbon-2"]} />
        <path d="M196 138C176 102 134 94 126 116c-6 18 28 32 70 22Z" fill={c.ribbon} />
        <path d="M186 130c-14-11-32-15-44-12" stroke={c["ribbon-2"]} strokeWidth="2.5" />
        <path d="M204 138c20-36 62-44 70-22 6 18-28 32-70 22Z" fill={c.ribbon} />
        <path d="M214 130c14-11 32-15 44-12" stroke={c["ribbon-2"]} strokeWidth="2.5" />
        <rect x="185" y="125" width="30" height="26" rx="9" fill={c.ribbon} />
      </g>

      <g data-part="tag-string" style={part}>
        <path
          d={`M210 150C222 182 234 216 ${round(pivot.x)} ${round(pivot.y)}`}
          strokeWidth="2.5"
        />
      </g>

      <g data-part="tag" style={tagPart}>
        <g transform={`rotate(${T.rotate} ${centre.x} ${centre.y})`}>
          <path d={tagPath} fill={c.kraft} fillRule="evenodd" />
          <circle cx={hole.x} cy={hole.y} r={hole.r + 5} stroke={c.foil} strokeWidth="3" />
          <path d={`M${hole.x - 2} ${hole.y + 6}c-4 6-10 9-16 6`} strokeWidth="2.5" />
        </g>
      </g>
    </IlloFrame>
  );
}
