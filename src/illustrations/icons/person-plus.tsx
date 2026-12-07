import { IconFrame, type IconProps } from "./_base";

export function PersonPlusIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <circle cx="9.5" cy="8.25" r="3.25" />
      <path d="M3.75 19.25c.5-3.1 2.85-5 5.75-5s5.25 1.9 5.75 5c.08.45-.27.75-.72.75H4.47c-.45 0-.8-.3-.72-.75Z" />
      <path d="M18.5 8v6M15.5 11h6" />
    </IconFrame>
  );
}
