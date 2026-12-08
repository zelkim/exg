import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * The Simbang Gabi Choir (church groups): a parol, the Filipino five-point
 * star lantern, with three hanging tails, singing a pair of beamed music notes.
 */
export default function ChurchGroups(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M24.5 36c-4 6-8 9-10 18l4.5 1c2-8 5-11 8.5-17ZM29.5 36c4 6 8 9 10 18l-4.5 1c-2-8-5-11-8.5-17Z" fill={c.foil} />
      <path d="M24.5 37c-1 7 1 12 0 19h5c1-7-1-12 0-19Z" fill={c.wrap} />
      <path
        d="M27 8 32.6 19.5 45.2 21.6 36.1 30.4 38.2 43 27 37.1 15.8 43 17.9 30.4 8.8 21.6 21.4 19.5Z"
        fill={c.ribbon}
      />
      <circle cx="27" cy="27.5" r="4" fill={c.paper} />
      <path d="M50 14v14M57.5 11v14" />
      <path d="M50 12.5 57.5 9v4.5L50 17Z" fill={c.wrap} />
      <ellipse cx="46.5" cy="28.5" rx="4" ry="3.3" fill={c.wrap} />
      <ellipse cx="54" cy="25.5" rx="4" ry="3.3" fill={c.wrap} />
    </GroupIconFrame>
  );
}
