import type { SVGProps } from "react";
import { c } from "../theme";

export type GroupIconProps = SVGProps<SVGSVGElement>;

/**
 * Root for every group icon: a 64 by 64 grid and the shared ink line.
 * The icon is artwork only. The tile behind it (a rounded square in
 * `--fill`) belongs to whatever shows the icon.
 */
export function GroupIconFrame({ children, ...props }: GroupIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke={c.line}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}
