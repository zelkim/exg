import { useId } from "react";
import { IlloFrame, type IllustrationProps } from "./_frame";
import { c } from "./theme";

/*
 * The two faces of the big gift tag on a drawn group page (viewBox 0 0 300 200,
 * the same box as `gift-tag`).
 *
 * Front: the kraft tag, dressed with a stitched panel, a holly sprig and a few
 * foil stars. Back: the same tag turned over, so its hole is on the right,
 * printed like wrapping paper (evergreen, foil stars) with a wax seal.
 */

/** Clear areas for live text, as fractions of the artwork's box. */
export const giftTagFacesLayout = {
  /** Front: left of the holly, inside the stitched panel. */
  front: { x: 0.31, y: 0.2, width: 0.52, height: 0.64 },
  /** Back: under the wax seal, left of the hole. */
  back: { x: 0.08, y: 0.52, width: 0.64, height: 0.32 },
} as const;

const TAG =
  "M78 22h204a10 10 0 0 1 10 10v136a10 10 0 0 1-10 10H78l-42-42V64ZM67 100a9 9 0 1 0-18 0 9 9 0 1 0 18 0Z";

/** A four-point foil star, centred on (x, y), `s` from centre to tip. */
const star = (x: number, y: number, s: number) =>
  `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`;

export function GiftTagFront(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 300 200" strokeWidth={2} {...props}>
      <path d={TAG} fill={c.kraft} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
      {/* Stitched panel on the body of the tag. */}
      <rect
        x="86"
        y="31"
        width="197"
        height="138"
        rx="6"
        stroke={c.foil}
        strokeWidth={1.25}
        strokeDasharray="5 4"
      />
      {/* Holly, top right. */}
      <g strokeWidth={1.5}>
        <path d="M264 48c-4-9-14-13-22-10 2 3 1 6-1 8 5 1 8 5 8 9 4-4 10-6 15-7Z" fill={c.wrap} />
        <path d="M264 48c4-9 14-13 22-10-2 3-1 6 1 8-5 1-8 5-8 9-4-4-10-6-15-7Z" fill={c["wrap-2"]} />
        <circle cx="260" cy="53" r="4" fill={c.ribbon} />
        <circle cx="268" cy="53" r="4" fill={c.ribbon} />
        <circle cx="264" cy="59" r="4" fill={c["ribbon-2"]} />
      </g>
      <g fill={c.foil} stroke="none">
        <path d={star(250, 82, 5)} />
        <path d={star(272, 96, 3.5)} />
        <path d={star(236, 64, 3)} />
      </g>
      <circle cx="58" cy="100" r="14" stroke={c.foil} strokeWidth={3} vectorEffect="non-scaling-stroke" />
      <path
        d="M54 95C42 84 24 77 13 83 2 89 3 110 15 116c12 6 28 0 39-11"
        stroke={c.line}
        vectorEffect="non-scaling-stroke"
      />
    </IlloFrame>
  );
}

export function GiftTagBack(props: IllustrationProps) {
  const id = useId().replace(/:/g, "");
  const pattern = `tag-print-${id}`;
  return (
    <IlloFrame viewBox="0 0 300 200" strokeWidth={2} {...props}>
      <defs>
        <pattern id={pattern} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d={star(6, 6, 3.5)} fill={c.foil} stroke="none" opacity={0.7} />
          <circle cx="18" cy="18" r="1.3" fill={c.paper} stroke="none" opacity={0.35} />
          <circle cx="18" cy="6" r="0.9" fill={c.foil} stroke="none" opacity={0.5} />
          <circle cx="6" cy="18" r="0.9" fill={c.foil} stroke="none" opacity={0.5} />
        </pattern>
      </defs>
      {/* Turned over: the same tag, mirrored, so the hole is on the right. */}
      <g transform="translate(300 0) scale(-1 1)">
        <path d={TAG} fill={c.wrap} fillRule="evenodd" stroke="none" />
        <path d={TAG} fill={`url(#${pattern})`} fillRule="evenodd" stroke="none" />
        <path d={TAG} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
        <circle cx="58" cy="100" r="14" stroke={c.foil} strokeWidth={3} vectorEffect="non-scaling-stroke" />
        <path
          d="M54 95C42 84 24 77 13 83 2 89 3 110 15 116c12 6 28 0 39-11"
          stroke={c.line}
          vectorEffect="non-scaling-stroke"
        />
      </g>
      {/* A band of plain paper behind the words, so the print never fights them. */}
      <rect x="17" y="100" width="197" height="68" rx="6" fill={c["wrap-2"]} stroke="none" />
      <rect
        x="17"
        y="31"
        width="197"
        height="138"
        rx="6"
        stroke={c.foil}
        strokeWidth={1.25}
        strokeDasharray="5 4"
      />
      {/* Wax seal. */}
      <g transform="translate(115 64)" stroke="none">
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return <circle key={i} cx={(Math.cos(a) * 21).toFixed(2)} cy={(Math.sin(a) * 21).toFixed(2)} r="5.5" fill={c.ribbon} />;
        })}
        <circle r="22" fill={c.ribbon} />
        <circle r="15" fill="none" stroke={c["ribbon-2"]} strokeWidth={2} />
        <path d={star(0, 0, 8)} fill={c.foil} />
      </g>
    </IlloFrame>
  );
}
