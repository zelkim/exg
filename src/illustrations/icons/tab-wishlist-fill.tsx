import { useId } from "react";
import { IconFrame, type IconProps } from "./_base";

/** Selected state of `tab-wishlist`: solid tag, hole and lines cut out. */
export function TabWishlistFillIcon(props: IconProps) {
  const mask = useId();
  return (
    <IconFrame {...props}>
      <mask id={mask}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <circle cx="12" cy="7.5" r="1.25" fill="#000" stroke="none" />
        <path d="M8.75 12.5h6.5M8.75 16h4" stroke="#000" />
      </mask>
      <path
        d="M9.25 3h5.5L19 7.25V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7.25Z"
        fill="currentColor"
        mask={`url(#${mask})`}
      />
    </IconFrame>
  );
}
