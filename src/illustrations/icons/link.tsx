import { IconFrame, type IconProps } from "./_base";

export function LinkIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M10.25 13.75a4 4 0 0 0 5.66 0l3.18-3.18a4 4 0 0 0-5.66-5.66l-1.06 1.06" />
      <path d="M13.75 10.25a4 4 0 0 0-5.66 0l-3.18 3.18a4 4 0 0 0 5.66 5.66l1.06-1.06" />
    </IconFrame>
  );
}
