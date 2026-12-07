import { IconFrame, type IconProps } from "./_base";

export function GiftIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <rect x="3.5" y="8.5" width="17" height="4" rx="1" />
      <path d="M5 12.5v6.5A1.5 1.5 0 0 0 6.5 20.5h11A1.5 1.5 0 0 0 19 19v-6.5M12 8.5v12" />
      <path d="M12 8.5C11 5.75 8.75 4 7.25 4.75S7 8.5 12 8.5ZM12 8.5c1-2.75 3.25-4.5 4.75-3.75S17 8.5 12 8.5Z" />
    </IconFrame>
  );
}
