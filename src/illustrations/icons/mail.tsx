import { IconFrame, type IconProps } from "./_base";

export function MailIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m3.75 7.5 8.25 6 8.25-6" />
    </IconFrame>
  );
}
