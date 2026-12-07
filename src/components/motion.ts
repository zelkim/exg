import type { Transition } from "motion/react";

/** Named springs from docs/design/tokens.md. Reduced motion is handled by <MotionConfig reducedMotion="user">. */
export const spring = {
  snappy: { type: "spring", visualDuration: 0.25, bounce: 0.15 },
  gentle: { type: "spring", visualDuration: 0.35, bounce: 0 },
  sheet: { type: "spring", visualDuration: 0.42, bounce: 0.08 },
  reveal: { type: "spring", visualDuration: 0.6, bounce: 0.28 },
} satisfies Record<string, Transition>;

/** The reduced-motion stand-in for any travel: a short cross-fade. */
export const fade = { duration: 0.2, ease: "easeOut" } satisfies Transition;
