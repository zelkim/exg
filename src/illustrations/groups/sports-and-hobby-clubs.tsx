import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * The Snowball League (sports and hobby clubs): a trophy cup with a star on
 * its bowl and a red bow tied round its stem.
 */
export default function SportsAndHobbyClubs(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M15 14C6 14 6 28 17 29M49 14c9 0 9 14-2 15" />
      <rect x="17" y="49" width="30" height="8" rx="2.5" fill={c.kraft} />
      <path d="M28.5 37h7v12h-7z" fill={c.wrap} />
      <path d="M14 9h36v9c0 12-8 20-18 20S14 30 14 18Z" fill={c.wrap} />
      <path
        d="M32 15.5 34.1 19.8 38.8 20.5 35.4 23.8 36.2 28.5 32 26.3 27.8 28.5 28.6 23.8 25.2 20.5 29.9 19.8Z"
        fill={c.paper}
      />
      <path d="M30 42c-1 2-3 4-6 6l3 2.5c2-2 4-4 5-7ZM34 42c1 2 3 4 6 6l-3 2.5c-2-2-4-4-5-7Z" fill={c["ribbon-2"]} />
      <path d="M32 42c-4-6-13-6-13-1s9 5 13 1ZM32 42c4-6 13-6 13-1s-9 5-13 1Z" fill={c.ribbon} />
      <rect x="29" y="39" width="6" height="6" rx="2" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
