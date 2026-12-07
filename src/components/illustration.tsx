import type { SVGProps } from "react";
import { illustrations } from "@/illustrations";

type Props = Omit<SVGProps<SVGSVGElement>, "name"> & {
  /** Key in src/illustrations/index.ts. See docs/illustrations/requests.md. */
  name: string;
  /** Describe the picture only when it carries meaning; omit when decorative. */
  label?: string;
};

/**
 * Renders a registered illustration, or a labelled placeholder box until the
 * artwork exists. Size it with className (e.g. "w-40 aspect-square").
 */
export function Illustration({ name, label, className, ...rest }: Props) {
  const Art = illustrations[name];
  const a11y = label ? ({ role: "img", "aria-label": label } as const) : ({ "aria-hidden": true } as const);

  if (Art) return <Art className={className} {...a11y} {...rest} />;

  return (
    <svg viewBox="0 0 120 120" className={className} data-placeholder-illustration={name} {...a11y} {...rest}>
      <rect
        x="2"
        y="2"
        width="116"
        height="116"
        rx="18"
        fill="currentColor"
        fillOpacity="0.05"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="1.5"
        strokeDasharray="5 5"
      />
      <text x="60" y="64" textAnchor="middle" fontSize="9" fill="currentColor" fillOpacity="0.55">
        {name}
      </text>
    </svg>
  );
}
