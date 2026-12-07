import { IconFrame, type IconProps } from "./_base";

export function TrashIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M4 6.5h16M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />
      <path d="m6 6.5.9 12.15A2 2 0 0 0 8.9 20.5h6.2a2 2 0 0 0 2-1.85L18 6.5" />
      <path d="M10 10.5v6M14 10.5v6" />
    </IconFrame>
  );
}
