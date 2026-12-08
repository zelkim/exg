import { IconFrame, type IconProps } from "./_base";

/** Hide: an eye with a line through it. */
export function EyeOffIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M9.9 6.05A9.7 9.7 0 0 1 12 5.75C17.75 5.75 21.25 12 21.25 12a16.3 16.3 0 0 1-2.6 3.35" />
      <path d="M6.6 7.6C4.15 9.3 2.75 12 2.75 12S6.25 18.25 12 18.25c1.7 0 3.2-.55 4.45-1.3" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="m3.75 3.75 16.5 16.5" />
    </IconFrame>
  );
}
