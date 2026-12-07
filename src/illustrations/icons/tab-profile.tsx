import { IconFrame, type IconProps } from "./_base";

/** A person inside a circle, like a display picture. */
export function TabProfileIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <circle cx="12" cy="12" r="8.75" />
      <circle cx="12" cy="10" r="3" />
      <path d="M6.4 18.6c1.3-2.05 3.3-3.1 5.6-3.1s4.3 1.05 5.6 3.1" />
    </IconFrame>
  );
}
