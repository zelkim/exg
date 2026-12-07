import { IconFrame, type IconProps } from "./_base";

/** Two people, the nearer one overlapping the further one. */
export function TabGroupsIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <circle cx="9" cy="8.25" r="3.25" />
      <path d="M3.25 19.25c.5-3.1 2.85-5 5.75-5s5.25 1.9 5.75 5c.08.45-.27.75-.72.75H3.97c-.45 0-.8-.3-.72-.75Z" />
      <path d="M15 5.4a2.75 2.75 0 1 1 1.6 5.6M17.4 14.35c2.05.4 3.4 2 3.8 4.2.08.45-.27.75-.72.75H17.9" />
    </IconFrame>
  );
}
