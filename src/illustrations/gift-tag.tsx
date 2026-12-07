import { IlloFrame, type IllustrationProps } from "./_frame";
import { c } from "./theme";

/**
 * Clear, flat area for live text, as fractions of the artwork's box
 * (viewBox 0 0 300 200). Everything right of the hole is plain kraft.
 */
export const giftTagLayout = {
  text: { x: 0.26, y: 0.16, width: 0.68, height: 0.68 },
} as const;

/**
 * The recurring gift tag: kraft, punched hole with a foil grommet on the
 * left, a short loop of string. Lines stay 2px at any size so the tag holds
 * up as a 40px chip and as a 300px card.
 */
export function GiftTag(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 300 200" strokeWidth={2} vectorEffect="non-scaling-stroke" {...props}>
      <path
        d="M78 22h204a10 10 0 0 1 10 10v136a10 10 0 0 1-10 10H78l-42-42V64ZM67 100a9 9 0 1 0-18 0 9 9 0 1 0 18 0Z"
        fill={c.kraft}
        fillRule="evenodd"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="58" cy="100" r="14" stroke={c.foil} strokeWidth={3} vectorEffect="non-scaling-stroke" />
      <path
        d="M54 95C42 84 24 77 13 83 2 89 3 110 15 116c12 6 28 0 39-11"
        stroke={c.line}
        vectorEffect="non-scaling-stroke"
      />
    </IlloFrame>
  );
}
