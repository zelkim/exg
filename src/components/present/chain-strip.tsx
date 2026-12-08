"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { GiftTag } from "@/components/gift-tag";
import { spring } from "@/components/motion";
import type { PairDTO } from "@/features/presentation/contract";
import type { PersonDTO } from "@/features/shared/types";

/** How many tags fit along the bottom before older ones give way to "…". */
const MAX_TAGS = 12;

/**
 * The loop so far, along the bottom of the big screen: every revealed name
 * as a small tag, joined by ribbon in show order. Because the draw is one
 * chain, the revealed pairs read as one line (Bea → Migo → Trish → …), and
 * nothing unrevealed is shown.
 *
 * `holdNewest` delays the newest tag until the unwrap on screen has shown
 * that name, so the strip never spoils the reveal.
 */
export function ChainStrip({ revealed, holdNewest }: { revealed: PairDTO[]; holdNewest: number }) {
  const reduce = useReducedMotion();
  if (revealed.length === 0) return null;
  const names: PersonDTO[] = [revealed[0].giver, ...revealed.map((pair) => pair.receiver)];
  const shown = names.slice(-MAX_TAGS);
  const clipped = names.length > shown.length;
  const newest = names.length - 1;

  return (
    <ol
      aria-hidden
      className="flex items-center justify-center px-[3vw] pb-[clamp(0.75rem,2.5vh,3rem)]"
      style={{ ["--tag-w" as string]: `min(clamp(5.5rem,9vw,15rem), ${(80 / (shown.length + (clipped ? 1 : 0))).toFixed(2)}vw)` }}
    >
      {clipped ? (
        <li className="pr-[0.6vw] font-display text-[length:clamp(1rem,2.4vh,3rem)] text-ink-3">…</li>
      ) : null}
      <AnimatePresence initial={false}>
        {shown.map((person, i) => {
          const index = names.length - shown.length + i;
          return (
            <TagItem
              key={`${index}-${person.id}`}
              person={person}
              joined={i > 0 || clipped}
              hold={index === newest ? holdNewest : 0}
              reduce={reduce}
            />
          );
        })}
      </AnimatePresence>
    </ol>
  );
}

/**
 * One tag in the strip. A held tag stays invisible (keeping its place, so the
 * strip doesn't shift) until `hold` seconds after it first appears. The hold is
 * a timer rather than an animation delay so it also applies when the strip
 * first mounts or the page reloads mid-reveal.
 */
function TagItem({
  person,
  joined,
  hold,
  reduce,
}: {
  person: PersonDTO;
  joined: boolean;
  hold: number;
  reduce: boolean | null;
}) {
  const [released, setReleased] = useState(false);
  useEffect(() => {
    if (hold <= 0) return;
    const timer = setTimeout(() => setReleased(true), hold * 1000);
    return () => clearTimeout(timer);
  }, [hold]);
  const visible = hold <= 0 || released;

  return (
    <motion.li
      className="flex items-center"
      initial={reduce ? { opacity: 0 } : { opacity: 0, x: -16 }}
      animate={visible ? (reduce ? { opacity: 1 } : { opacity: 1, x: 0 }) : { opacity: 0 }}
      exit={{ opacity: 0 }}
      transition={reduce ? { duration: 0.3 } : spring.gentle}
    >
      {joined ? (
        <span className="h-[max(3px,0.5vh)] w-[calc(var(--tag-w)*0.18)] rounded-full bg-[var(--ill-ribbon)]" />
      ) : null}
      <GiftTag className="w-[var(--tag-w)] drop-shadow-sm">
        <span
          className="max-w-full truncate font-display leading-tight text-kraft-ink"
          style={{ fontSize: `clamp(0.625rem, ${(150 / Math.max(person.username.length, 5)).toFixed(1)}cqi, 3rem)` }}
        >
          {person.username}
        </span>
      </GiftTag>
    </motion.li>
  );
}
