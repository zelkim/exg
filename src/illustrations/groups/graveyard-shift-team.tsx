import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Night Owls of the North Pole (Graveyard Shift Team): an owl in a small Santa hat in front of a crescent moon. */
export default function GraveyardShiftTeam(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M22 6A14 14 0 0 0 22 34 18 18 0 0 1 22 6Z" fill={c.paper} />
      <path d="M20 40c0-12 6-18 16-18s16 6 16 18-6 17-16 17-16-5-16-17Z" fill={c.wrap} />
      <circle cx="30" cy="36" r="6" fill={c.paper} />
      <circle cx="42" cy="36" r="6" fill={c.paper} />
      <circle cx="30" cy="36.5" r="2.2" fill={c["wrap-2"]} stroke="none" />
      <circle cx="42" cy="36.5" r="2.2" fill={c["wrap-2"]} stroke="none" />
      <path d="M33 42h6l-3 5Z" fill={c.foil} />
      <path d="M24 22c2-10 13-15 24-12l-1 12Z" fill={c.ribbon} />
      <rect x="21" y="20" width="30" height="6" rx="3" fill={c.paper} />
      <circle cx="49" cy="10" r="3.5" fill={c.paper} />
    </GroupIconFrame>
  );
}
