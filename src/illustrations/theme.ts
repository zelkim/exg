// Colour for the spot illustrations.
//
// Every fill and line comes from the illustration palette in
// docs/design/tokens.md (`--ill-*`, defined in src/app/globals.css for light
// and dark). The fallbacks are the light values, used only if the stylesheet
// is missing. `illoPalette` mirrors the tokens so artwork can be rendered and
// checked outside the browser; the CSS variables are the source of truth.

export const illoPalette = {
  light: {
    line: "#2B3330",
    wrap: "#2E6B52",
    "wrap-2": "#245742",
    ribbon: "#B3284F",
    "ribbon-2": "#8A1C3C",
    paper: "#FBFAF6",
    kraft: "#E4D0AE",
    foil: "#C49A3A",
    shadow: "rgb(23 28 25 / 0.12)",
  },
  dark: {
    line: "#C9D1CC",
    wrap: "#2F6B53",
    "wrap-2": "#25563F",
    ribbon: "#D45277",
    "ribbon-2": "#A83A5B",
    paper: "#E9E6DE",
    kraft: "#4A3C2C",
    foil: "#D8B45C",
    shadow: "rgb(0 0 0 / 0.45)",
  },
} as const;

export type IlloColor = keyof typeof illoPalette.light;

/** `fill={c.wrap}` and so on: `var(--ill-wrap, #2E6B52)`. */
export const c = Object.fromEntries(
  Object.entries(illoPalette.light).map(([k, v]) => [k, `var(--ill-${k}, ${v})`]),
) as Record<IlloColor, string>;
