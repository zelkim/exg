"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { spring } from "@/components/motion";

/**
 * Once the sign-in form has scrolled up out of view (while reading "How it
 * works"), a pill floats at the bottom that takes you back up to it.
 */
export function BackToSignIn({ targetId }: { targetId: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      // Only once it's gone off the top: not while it's still below, on a short first load.
      setShow(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  return (
    <AnimatePresence>
      {show ? (
        <motion.button
          type="button"
          onClick={() => window.scrollTo({ top: 0 })}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={spring.snappy}
          className="pressable fixed bottom-[calc(var(--safe-bottom)+20px)] left-1/2 z-40 -ml-[4.5rem] inline-flex min-h-11 w-36 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-headline font-semibold text-on-accent shadow-[var(--shadow-sheet)]"
        >
          <Icon name="chevron-right" className="size-[1.05em] -rotate-90" />
          Sign in
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
