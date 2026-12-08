import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** The Kris Kringle Circle (Internal Affairs / Membership): a green member ID badge with a gold star, hung on a cranberry lanyard. */
export default function InternalAffairs(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M14 6l14 18M50 6 36 24" strokeWidth={7.5} />
      <path d="M14 6l14 18M50 6 36 24" stroke={c.ribbon} strokeWidth={2.5} />
      <rect x="14" y="24" width="36" height="32" rx="4" fill={c.wrap} />
      <rect x="27" y="20" width="10" height="8" rx="2" fill={c.foil} />
      <path d="M32 31 34.6 36.4 40.6 37.2 36.2 41.2 37.3 47.1 32 44.2 26.7 47.1 27.8 41.2 23.4 37.2 29.4 36.4Z" fill={c.foil} />
    </GroupIconFrame>
  );
}
