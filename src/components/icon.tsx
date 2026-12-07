import type { SVGProps } from "react";
import { icons } from "@/illustrations/icons";

type Props = Omit<SVGProps<SVGSVGElement>, "name"> & {
  /** Key in src/illustrations/icons/index.ts. */
  name: string;
  /** Only for icons that stand alone without visible text. */
  label?: string;
};

/**
 * Renders a registered icon, or a neutral placeholder glyph until it exists.
 * Icons draw with currentColor and default to 1em so they match adjacent text.
 */
export function Icon({ name, label, width = "1em", height = "1em", ...rest }: Props) {
  const Glyph = icons[name];
  const a11y = label ? ({ role: "img", "aria-label": label } as const) : ({ "aria-hidden": true } as const);

  if (Glyph) return <Glyph width={width} height={height} {...a11y} {...rest} />;

  return (
    <svg viewBox="0 0 24 24" width={width} height={height} data-placeholder-icon={name} {...a11y} {...rest}>
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeDasharray="3 3"
      />
    </svg>
  );
}
