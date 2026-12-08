"use client";

import { motion, useReducedMotion } from "motion/react";
import { spring } from "@/components/motion";
import { loopLine } from "@/components/present/title-scene";
import type { PresentScale } from "@/components/present/scale";
import { Avatar } from "@/components/ui/avatar";
import type { PersonDTO } from "@/features/shared/types";

const R = 38; // ring radius, in % of the square
const STAGGER = 0.28; // seconds between people joining

function seatAt(i: number, n: number) {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  return { x: 50 + R * Math.cos(angle), y: 50 + R * Math.sin(angle) };
}

/** Avatar width as a % of the ring, shrinking as the group grows. */
function seatSize(n: number) {
  if (n <= 6) return 15;
  if (n <= 10) return 12;
  if (n <= 16) return 9;
  return 7;
}

/**
 * The finale: everyone around a ring in show order, each joined to the person
 * they give to by a ribbon arc that draws in, and "Everyone's covered." in the
 * middle. Sized with container units so one layout serves the TV and phones.
 * Reduced motion: people and ribbons fade in; nothing draws or travels.
 */
export function FinaleScene({ loop, scale }: { loop: PersonDTO[]; scale: PresentScale }) {
  const reduce = useReducedMotion();
  const n = loop.length;
  const size = seatSize(n);
  const seats = loop.map((_, i) => seatAt(i, n));
  const ribbonStart = 0.4 + n * STAGGER * 0.5;

  return (
    <div
      aria-hidden
      className={`@container relative aspect-square ${
        scale === "tv" ? "w-[min(72vh,70vw)]" : "w-[min(94vw,62dvh)]"
      }`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible" fill="none">
        {seats.map((from, i) => {
          const to = seats[(i + 1) % n];
          // The arc of the ring itself, from each giver to their receiver.
          const d = `M${from.x.toFixed(2)} ${from.y.toFixed(2)}A${R} ${R} 0 0 1 ${to.x.toFixed(2)} ${to.y.toFixed(2)}`;
          const delay = ribbonStart + i * STAGGER;
          return (
            <g key={i}>
              <motion.path
                d={d}
                stroke="var(--ill-ribbon)"
                strokeWidth={1.6}
                strokeLinecap="round"
                initial={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
                animate={reduce ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
                transition={
                  reduce
                    ? { duration: 0.4, delay: ribbonStart }
                    : { pathLength: { duration: 0.5, ease: [0.4, 0, 0.2, 1], delay }, opacity: { duration: 0.01, delay } }
                }
              />
              <motion.path
                d={d}
                stroke="var(--ill-ribbon-2)"
                strokeWidth={0.35}
                strokeDasharray="1.2 1.4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.8 }}
                transition={{ duration: 0.3, delay: (reduce ? ribbonStart : delay) + 0.45 }}
              />
            </g>
          );
        })}
      </svg>

      {loop.map((person, i) => (
        <motion.div
          key={person.id}
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
          style={{ left: `${seats[i].x}%`, top: `${seats[i].y}%`, width: `${size}%` }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          transition={reduce ? { duration: 0.3, delay: 0.2 } : { ...spring.reveal, delay: 0.2 + i * STAGGER * 0.5 }}
        >
          <Avatar person={person} size="fluid" className="aspect-square w-full ring-[length:0.5cqi] ring-bg" />
          <span
            className="absolute top-full mt-[0.6cqi] w-max max-w-[22cqi] truncate rounded-full bg-bg/85 px-[1cqi] text-center font-display leading-tight text-ink"
            style={{ fontSize: `clamp(0.75rem, ${n <= 10 ? 3 : 2.3}cqi, 4rem)` }}
          >
            {person.username}
          </span>
        </motion.div>
      ))}

      <motion.div
        className="absolute inset-0 flex flex-col items-center justify-center gap-[1.5cqi] text-center"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={reduce ? { duration: 0.4, delay: ribbonStart } : { ...spring.gentle, delay: ribbonStart + n * STAGGER }}
      >
        <p className="max-w-[46cqi] font-display text-[length:7cqi] leading-[1.05] text-ink [text-wrap:balance]">
          Everyone’s covered.
        </p>
        <p className="text-[length:clamp(0.9375rem,2.8cqi,3.5rem)] text-ink-2">{loopLine(n)}</p>
      </motion.div>
    </div>
  );
}
