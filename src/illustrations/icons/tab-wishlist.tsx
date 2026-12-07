import { IconFrame, type IconProps } from "./_base";

/** A gift tag with two written lines: the list you hand to your Santa. */
export function TabWishlistIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M9.25 3h5.5L19 7.25V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7.25Z" />
      <circle cx="12" cy="7.5" r="1.25" />
      <path d="M8.75 12.5h6.5M8.75 16h4" />
    </IconFrame>
  );
}
