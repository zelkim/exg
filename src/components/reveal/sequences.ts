import type { AnimationSequence } from "motion/react";

/**
 * The unwrap choreography, shared by the personal Reveal and presentation
 * mode. Every sequence targets class and data-part selectors inside a
 * `useAnimate` scope that holds:
 *
 * - `.reveal-gift`: the `reveal-gift` illustration filling a square stage
 * - `.reveal-tag` (absolute, `inset-x-[6%] top-[22%]`, the live tag) with
 *   `.reveal-tag-inner` (the 3D flipper) inside it
 * - `.reveal-name`: the name on the tag
 * - `.reveal-after`: whatever rises in once the name has settled
 */
export type GiftLayout = { tag: { x: number; y: number; width: number; height: number; rotate: number } };

// The live tag is 88% of the stage wide, 3:2, with its top at 22% of the stage.
export const TAG_W = 0.88;
export const TAG_TOP = 0.22;

/** Where the live tag starts so it lifts off exactly from the drawn tag. */
export function tagStart({ tag }: GiftLayout) {
  const tagH = (TAG_W * 2) / 3;
  const cx = (tag.x + tag.width / 2) / 400;
  const cy = (tag.y + tag.height / 2) / 400;
  return {
    x: `${(((cx - 0.5) / TAG_W) * 100).toFixed(1)}%`,
    y: `${(((cy - (TAG_TOP + tagH / 2)) / tagH) * 100).toFixed(1)}%`,
    scale: tag.width / 400 / TAG_W,
    rotate: tag.rotate,
  };
}

export const part = (name: string) => `[data-part="${name}"]`;

/** About two seconds of anticipation, then the tag turns over to show the name. */
export const fullSequence = (layout: GiftLayout): AnimationSequence => {
  const start = tagStart(layout);
  const sequence: AnimationSequence = [
  [".reveal-gift", { rotate: [0, -3, 3, -2, 2, 0] }, { duration: 0.6, at: 0.45, ease: "easeInOut" }],
  [".reveal-gift", { rotate: [0, -2, 2, 0] }, { duration: 0.4, at: 1.0, ease: "easeInOut" }],
  [part("bow"), { y: -40, scale: 1.25, opacity: 0 }, { duration: 0.45, at: 1.35, ease: "easeIn" }],
  [part("ribbon-horizontal"), { x: 260, opacity: 0 }, { duration: 0.5, at: 1.4, ease: [0.5, 0, 0.75, 0] }],
  [part("ribbon-vertical"), { y: -220, opacity: 0 }, { duration: 0.5, at: 1.45, ease: [0.5, 0, 0.75, 0] }],
  [part("tag-string"), { opacity: 0 }, { duration: 0.2, at: 1.45 }],
  [part("lid"), { y: -110, rotate: -10, opacity: 0 }, { duration: 0.5, at: 1.7, ease: [0.4, 0, 0.6, 1] }],
  [part("tag"), { opacity: 0 }, { duration: 0.15, at: 1.9 }],
  [part("box"), { y: 60, opacity: 0 }, { duration: 0.4, at: 1.75, ease: "easeIn" }],
  [part("shadow"), { opacity: 0 }, { duration: 0.3, at: 1.75 }],
  [".reveal-tag", { opacity: [0, 1] }, { duration: 0.15, at: 1.9 }],
  [
    ".reveal-tag",
    { scale: [start.scale, 1], x: [start.x, "0%"], y: [start.y, "0%"], rotate: [start.rotate, -3] },
    { type: "spring", visualDuration: 0.6, bounce: 0.28, at: 1.9 },
  ],
  [".reveal-tag-inner", { rotateY: [180, 0] }, { type: "spring", visualDuration: 0.7, bounce: 0.22, at: 2.0 }],
  [".reveal-name", { opacity: [0, 1], y: [8, 0] }, { duration: 0.3, at: 2.35 }],
  [".reveal-after", { opacity: [0, 1], y: [24, 0] }, { duration: 0.45, at: 2.6, ease: [0.2, 0.9, 0.3, 1] }],
  ];
  // The timings above count from the gift's old entrance; the wobble now starts on the tap.
  return sequence.map((segment) => {
    const [target, keyframes, options] = segment as unknown as [unknown, unknown, { at?: unknown } | undefined];
    if (typeof options?.at !== "number") return segment;
    return [target, keyframes, { ...options, at: options.at - 0.45 }] as unknown as typeof segment;
  });
};

/** Seconds into `fullSequence` when the tag starts to turn over (the moment to chime). */
export const FULL_TAG_FLIP_AT = 1.55;

/** Reduced motion: the closed gift cross-fades to the named tag, then the content. Nothing travels. */
export const calmSequence: AnimationSequence = [
  [".reveal-gift", { opacity: 0 }, { duration: 0.4, at: 0.3 }],
  [".reveal-tag", { opacity: [0, 1] }, { duration: 0.4, at: 0.3 }],
  [".reveal-name", { opacity: [0, 1] }, { duration: 0.3, at: 0.5 }],
  [".reveal-after", { opacity: [0, 1] }, { duration: 0.4, at: 0.8 }],
];

/** Seconds into `calmSequence` when the named tag is showing. */
export const CALM_TAG_AT = 0.3;

/** The closed gift settling in while it waits to be opened. */
export const arrive: AnimationSequence = [
  [".reveal-gift", { opacity: [0, 1], scale: [0.92, 1], y: [24, 0] }, { duration: 0.45, ease: [0.2, 0.9, 0.3, 1] }],
  [".reveal-gate", { opacity: [0, 1], y: [12, 0] }, { duration: 0.35, at: 0.25 }],
];
export const arriveCalm: AnimationSequence = [
  [".reveal-gift", { opacity: [0, 1] }, { duration: 0.3 }],
  [".reveal-gate", { opacity: [0, 1] }, { duration: 0.3, at: 0.1 }],
];
