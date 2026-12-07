import { IlloFrame, type IllustrationProps } from "./_frame";
import { Bow, Sparkle, Tag } from "./_parts";
import { c } from "./theme";

const stripes = [118, 128, 138, 168, 178, 188];

/** Three wrapped gifts, stacked with some air, one kraft tag swinging loose. */
export function SignInHero(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 400 300" {...props}>
      <ellipse cx="205" cy="263" rx="158" ry="8" fill={c.shadow} stroke="none" />

      {/* big gift */}
      <rect x="70" y="166" width="170" height="96" rx="3" fill={c.wrap} />
      <rect x="70" y="205" width="170" height="20" fill={c.ribbon} />
      <rect x="143" y="166" width="24" height="96" fill={c.ribbon} />
      <rect x="62" y="140" width="186" height="32" rx="4" fill={c.wrap} />
      <rect x="143" y="140" width="24" height="32" fill={c.ribbon} />
      <Sparkle x={96} y={188} r={4} />
      <Sparkle x={214} y={244} r={4} />
      <Sparkle x={92} y={155} r={3} />
      <Sparkle x={222} y={185} r={3} />

      {/* paper gift on top, set down a little crooked */}
      <g transform="rotate(-5 155 140)">
        <rect x="112" y="88" width="86" height="52" rx="2" fill={c.paper} />
        <path
          d={stripes.map((x) => `M${x} 96v38`).join("")}
          stroke={c.wrap}
          strokeWidth="1.5"
          strokeOpacity="0.55"
        />
        <rect x="149" y="88" width="12" height="52" fill={c.ribbon} />
        <rect x="106" y="74" width="98" height="18" rx="3" fill={c.paper} />
        <rect x="149" y="74" width="12" height="18" fill={c.ribbon} />
        <Bow x={155} y={72} s={0.42} />
      </g>

      {/* small gift to the right */}
      <rect x="262" y="200" width="76" height="62" rx="2" fill={c.wrap} />
      <rect x="294" y="200" width="12" height="62" fill={c.ribbon} />
      <rect x="256" y="188" width="88" height="18" rx="3" fill={c.wrap} />
      <rect x="294" y="188" width="12" height="18" fill={c.ribbon} />
      <Sparkle x={276} y={226} r={3} />
      <Sparkle x={324} y={246} r={3} />
      <Bow x={300} y={186} s={0.36} />

      {/* the loose tag */}
      <path d="M160 74c28 2 62 18 78 50" strokeWidth="2" />
      <Tag x={238} y={124} w={62} h={36} angle={74} />

      <Sparkle x={302} y={112} r={7} />
      <Sparkle x={326} y={138} r={3.5} />
    </IlloFrame>
  );
}
