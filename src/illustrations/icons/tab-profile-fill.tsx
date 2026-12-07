import { useId } from "react";
import { IconFrame, type IconProps } from "./_base";

/** Selected state of `tab-profile`: solid disc with the person cut out. */
export function TabProfileFillIcon(props: IconProps) {
  const mask = useId();
  return (
    <IconFrame {...props}>
      <mask id={mask}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <circle cx="12" cy="10" r="3" fill="#000" stroke="#000" />
        <path d="M6.4 18.6c1.3-2.05 3.3-3.1 5.6-3.1s4.3 1.05 5.6 3.1C16.1 20 14.15 20.75 12 20.75S7.9 20 6.4 18.6Z" fill="#000" stroke="#000" />
        {/* keep a closed rim below the shoulders */}
        <circle cx="12" cy="12" r="8.75" fill="none" stroke="#fff" strokeWidth="2.6" />
      </mask>
      <circle cx="12" cy="12" r="8.75" fill="currentColor" mask={`url(#${mask})`} />
    </IconFrame>
  );
}
