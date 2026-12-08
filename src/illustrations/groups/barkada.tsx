import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * The Monito Monita Barkada (Barkada / friend group): three baubles hanging
 * together at different heights, one striped, one dotted, one zigzagged.
 */
export default function Barkada(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M14 6v18M32 6v28M50 6v14" />
      <circle cx="14" cy="35" r="9.5" fill={c.wrap} />
      <path d="M4.8 33h18.4v4H4.8z" fill={c.paper} stroke="none" />
      <circle cx="14" cy="35" r="9.5" />
      <rect x="10.5" y="22" width="7" height="4" rx="1" fill={c.foil} />
      <circle cx="32" cy="45" r="10.5" fill={c.ribbon} />
      <circle cx="27.5" cy="43" r="2" fill={c.paper} stroke="none" />
      <circle cx="36" cy="41" r="2" fill={c.paper} stroke="none" />
      <circle cx="33" cy="49.5" r="2" fill={c.paper} stroke="none" />
      <rect x="28.5" y="32" width="7" height="4" rx="1" fill={c.foil} />
      <circle cx="50" cy="31" r="9.5" fill={c.paper} />
      <path d="M41.5 31l4-4 4.5 4.5 4.5-4.5 4 4" stroke={c["ribbon-2"]} />
      <rect x="46.5" y="18" width="7" height="4" rx="1" fill={c.foil} />
    </GroupIconFrame>
  );
}
