import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

const ANTLER = "M25 24 17 9M20 15l-8-2M22 19l-6 3";

/**
 * Sports, "The Reindeer Games": a basketball wearing reindeer antlers, dot eyes
 * and a red nose.
 */
export default function Sports(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      {[undefined, "matrix(-1 0 0 1 64 0)"].map((t) => (
        <g key={t ?? "l"} transform={t}>
          <path d={ANTLER} strokeWidth={8} />
          <path d={ANTLER} stroke={c.kraft} strokeWidth={3.5} />
        </g>
      ))}
      <circle cx="32" cy="39" r="18" fill={c.kraft} />
      <path d="M32 21v36M14 39h36M20 26c6 7 6 19 0 26M44 26c-6 7-6 19 0 26" />
      <circle cx="32" cy="41" r="6" fill={c.ribbon} />
      <circle cx="26.5" cy="32" r="2.2" fill={c.line} stroke="none" />
      <circle cx="37.5" cy="32" r="2.2" fill={c.line} stroke="none" />
    </GroupIconFrame>
  );
}
