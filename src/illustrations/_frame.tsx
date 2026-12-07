import type { SVGProps } from "react";
import { c } from "./theme";

export type IllustrationProps = SVGProps<SVGSVGElement>;

/** Root for every spot illustration: viewBox plus the shared ink line. */
export function IlloFrame({ children, ...props }: IllustrationProps & { viewBox: string }) {
  return (
    <svg
      fill="none"
      stroke={c.line}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}
