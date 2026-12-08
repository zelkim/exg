"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { spring } from "@/components/motion";
import { scaleClasses, type PresentScale } from "@/components/present/scale";

const BEAT_MS = 900;

/**
 * 3, 2, 1 before the first pair. Each number springs in and bursts away; with
 * reduced motion they simply cross-fade in place. Calls `onDone` after the 1.
 */
export function Countdown({ scale, onDone }: { scale: PresentScale; onDone: () => void }) {
  const [n, setN] = useState(3);
  const reduce = useReducedMotion();
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (n > 1) setN(n - 1);
      else onDoneRef.current();
    }, BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [n]);

  return (
    <div className="absolute inset-0 grid place-items-center" role="timer" aria-label={`Starting in ${n}`}>
      <AnimatePresence initial>
        <motion.span
          key={n}
          aria-hidden
          className={`col-start-1 row-start-1 font-display text-berry tabular-nums ${scaleClasses[scale].countdown}`}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.5 }}
          transition={reduce ? { duration: 0.2 } : { ...spring.reveal, opacity: { duration: 0.2 } }}
        >
          {n}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
