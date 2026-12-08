import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Publications, "The Yuletide Press": a newspaper page with a headline bar,
 * a cranberry photo block and text bars, and a holly sprig on its corner.
 */
export default function Publications(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="11" y="13" width="40" height="44" rx="3" fill={c.paper} />
      <g stroke={c["wrap-2"]}>
        <path d="M17 22h22" strokeWidth={4} />
        <path d="M33 31h12M33 37h12M17 45h28M17 51h20" />
      </g>
      <rect x="17" y="28" width="11" height="11" rx="1.5" fill={c.ribbon} stroke={c["ribbon-2"]} />
      <path d="M47 15c-2-8 3-12 11-10-1 7-5 11-11 10Z" fill={c.wrap} />
      <path d="M47 15c-7-4-14-1-14 3 5 4 12 2 14-3Z" fill={c.wrap} />
      <circle cx="49" cy="20" r="4" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
