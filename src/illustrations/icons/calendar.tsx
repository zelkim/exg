import { IconFrame, type IconProps } from "./_base";

export function CalendarIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.75h17M8 3v4M16 3v4" />
      <circle cx="15.75" cy="15.25" r="1.25" fill="currentColor" stroke="none" />
    </IconFrame>
  );
}
