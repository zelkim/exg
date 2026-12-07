import { IlloFrame, type IllustrationProps } from "./_frame";
import { c } from "./theme";

const rules = [96, 110, 124, 138, 152];

/** Fir needles either side of a stem that runs along +x from 0 to 72. */
const needles = [6, 14, 22, 30, 38, 46, 54, 62]
  .map((x, i) => {
    const l = 15 - i * 0.9;
    return `M${x} 0l${l * 0.6} ${-l}M${x} 0l${l * 0.6} ${l}`;
  })
  .join("");

/** An open notebook with blank ruled pages, a pencil and a sprig of fir. */
export function EmptyWishlist(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 240 240" {...props}>
      <ellipse cx="120" cy="204" rx="92" ry="7" fill={c.shadow} stroke="none" />
      <g transform="rotate(-4 120 130)">
        {/* cover */}
        <path d="M24 76v112c34-6 70-4 96 8 26-12 62-14 96-8V76Z" fill={c.wrap} />
        {/* pages */}
        <path d="M120 74c-24-12-60-14-88-8v114c28-6 64-4 88 8Z" fill={c.paper} />
        <path d="M120 74c24-12 60-14 88-8v114c-28-6-64-4-88 8Z" fill={c.paper} />
        <path
          d={rules.map((y) => `M44 ${y - 4}c22-3 46-1 64 5M132 ${y + 1}c18-6 42-8 64-5`).join("")}
          stroke={c.wrap}
          strokeWidth="1.5"
          strokeOpacity="0.35"
        />
        <path d="M120 74v114" stroke={c["wrap-2"]} strokeWidth="2" strokeOpacity="0.6" />
      </g>

      {/* sprig, laid across the corner of the left page */}
      <g transform="translate(34 56) rotate(30)">
        <path d="M0 0h76" strokeWidth="2.5" />
        <path d={needles} stroke={c.wrap} strokeWidth="4.5" />
        <path d={needles} stroke={c["wrap-2"]} strokeWidth="1.5" />
        <circle cx="-2" cy="-6" r="5" fill={c.ribbon} strokeWidth="2" />
        <circle cx="-4" cy="5" r="4.5" fill={c.ribbon} strokeWidth="2" />
      </g>

      {/* pencil */}
      <g transform="translate(134 196) rotate(-50)">
        <path d="M0-6h84v12H0Z" fill={c.foil} />
        <path d="M84-6l18 6-18 6Z" fill={c.kraft} />
        <path d="M97-1.7 102 0l-5 1.7Z" fill={c.line} stroke="none" />
        <path d="M-12-6H0v12h-12a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3Z" fill={c.ribbon} />
        <path d="M0 0h84" strokeWidth="1.5" strokeOpacity="0.4" />
      </g>
    </IlloFrame>
  );
}
