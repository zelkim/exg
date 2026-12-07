import { IlloFrame, type IllustrationProps } from "./_frame";
import { Bow, Tag } from "./_parts";
import { c } from "./theme";

/** An envelope tied with a cranberry ribbon, a tiny tag and a foil postmark. */
export function Invite(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 240 240" {...props}>
      <ellipse cx="122" cy="200" rx="88" ry="7" fill={c.shadow} stroke="none" />
      <g transform="rotate(-5 120 130)">
        <rect x="34" y="70" width="172" height="118" rx="6" fill={c.paper} />
        <path d="M38 184 104 130M202 184l-66-54" stroke={c["wrap-2"]} strokeWidth="1.5" strokeOpacity="0.5" />
        {/* lines drawn on paper use wrap-2: the ink line is too pale on paper in dark mode */}
        <path d="M36 74 120 138l84-64" fill={c.paper} stroke={c["wrap-2"]} strokeWidth="2.5" />
        {/* postmark */}
        <g stroke={c.foil} strokeWidth="2">
          <circle cx="66" cy="150" r="15" />
          <circle cx="66" cy="150" r="11" strokeWidth="1" strokeDasharray="1.5 2.5" />
          <path d="M84 145c4-3 7 3 11 0s7 3 11 0M84 153c4-3 7 3 11 0s7 3 11 0" />
        </g>
        <rect x="111" y="70" width="18" height="118" fill={c.ribbon} />
        <path d={`M120 140c10 16 20 26 34 32`} strokeWidth="2" />
        <Tag x={154} y={172} w={42} h={26} angle={28} />
        <Bow x={120} y={136} s={0.5} />
      </g>
    </IlloFrame>
  );
}
