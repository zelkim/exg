import { IconFrame, type IconProps } from "./_base";

export function PhotoIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <path d="m4 17 4.5-4.5 4 4 2.5-2.5 4.5 4.5" />
      <circle cx="15.25" cy="9.5" r="1.5" />
    </IconFrame>
  );
}
