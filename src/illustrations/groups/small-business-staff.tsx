import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

const stripes = [8, 16, 24, 32, 40, 48];

/**
 * The Little Shop of Cheer (co-working space or small business staff): a
 * small shopfront with a striped awning and a wreath on its door.
 */
export default function SmallBusinessStaff(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="11" y="24" width="42" height="32" rx="2" fill={c.wrap} />
      <rect x="24" y="34" width="16" height="21" fill={c.paper} />
      <path
        d="M32 37.5a6 6 0 1 1 0 12 6 6 0 1 1 0-12Zm0 3.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 1 0 0-5.4Z"
        fill={c.wrap}
        fillRule="evenodd"
        strokeWidth={1.5}
      />
      <circle cx="32" cy="49" r="2.2" fill={c.ribbon} strokeWidth={1.5} />
      {stripes.map((x, i) => (
        <path key={x} d={`M${x} 12h8v13a4 4 0 0 1-8 0Z`} fill={i % 2 ? c.paper : c.ribbon} />
      ))}
    </GroupIconFrame>
  );
}
