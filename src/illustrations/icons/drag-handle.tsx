import { IconFrame, type IconProps } from "./_base";

export function DragHandleIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M5 8h14M5 12h14M5 16h14" />
    </IconFrame>
  );
}
