import { IconFrame, type IconProps } from "./_base";

export function EllipsisIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <g fill="currentColor" stroke="none">
        <circle cx="5.5" cy="12" r="1.6" />
        <circle cx="12" cy="12" r="1.6" />
        <circle cx="18.5" cy="12" r="1.6" />
      </g>
    </IconFrame>
  );
}
