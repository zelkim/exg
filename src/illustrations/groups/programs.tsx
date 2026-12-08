import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** The Party Planners (Programs): a small stage with cranberry curtains drawn back and a gold star in the spotlight. */
export default function Programs(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="10" y="12" width="44" height="36" fill={c.wrap} />
      <path d="M10 14h14c-2 12-6 22-1 34H10ZM54 14H40c2 12 6 22 1 34h13Z" fill={c.ribbon} />
      <path d="M7 8h50v6c-4 4-8 4-12 0-4 4-8 4-13 0-5 4-9 4-13 0-4 4-8 4-12 0Z" fill={c.ribbon} />
      <rect x="6" y="47" width="52" height="8" rx="2" fill={c.kraft} />
      <path d="M32 24 34.6 29.4 40.6 30.2 36.2 34.2 37.3 40.1 32 37.2 26.7 40.1 27.8 34.2 23.4 30.2 29.4 29.4Z" fill={c.foil} />
    </GroupIconFrame>
  );
}
