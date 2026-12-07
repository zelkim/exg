import { IconFrame, type IconProps } from "./_base";

export function CameraIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M3.5 9a2 2 0 0 1 2-2h2.25L9.25 5h5.5l1.5 2h2.25a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" />
      <circle cx="12" cy="13" r="3.5" />
    </IconFrame>
  );
}
