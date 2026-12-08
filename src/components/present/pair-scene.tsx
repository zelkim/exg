"use client";

import { useAnimate, useReducedMotion, type AnimationSequence } from "motion/react";
import { useEffect } from "react";
import { GiftTagBack, GiftTagFront, NameOnTag } from "@/components/gift-tag";
import { Illustration } from "@/components/illustration";
import { scaleClasses, type PresentScale } from "@/components/present/scale";
import { calmSequence, fullSequence } from "@/components/reveal/sequences";
import { Avatar } from "@/components/ui/avatar";
import { revealGiftLayout } from "@/illustrations";
import type { PersonDTO } from "@/features/shared/types";

// Alongside the shared unwrap: the "you're up" heading and the empty seat fade
// out just as the receiver rises in (`.reveal-after` lands at 2.15s / 0.8s).
const fullExtras: AnimationSequence = [[".present-before", { opacity: 0 }, { duration: 0.3, at: 2.05 }]];
const calmExtras: AnimationSequence = [[".present-before", { opacity: 0 }, { duration: 0.3, at: 0.75 }]];

/**
 * One pair of the show, across its two steps. While only `giver` is given
 * (GIVER) the wrapped gift wiggles gently beside "{giver}, you're up". When
 * `receiver` arrives (RECEIVER) the gift unwraps with the Reveal's own
 * choreography, the tag turns over to the receiver's name, and the receiver
 * takes the empty seat. Keep it mounted across the two steps of a pair so
 * the unwrap starts from the wiggling gift; it also plays straight away when
 * mounted already revealed. Reduced motion: no wiggle, and the calm
 * cross-fade instead of the unwrap.
 *
 * Decorative for assistive tech: the stage announces each step in words.
 */
export function PairScene({
  pairIndex,
  pairCount,
  giver,
  receiver,
  scale,
}: {
  pairIndex: number;
  pairCount: number;
  giver: PersonDTO;
  receiver?: PersonDTO;
  scale: PresentScale;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion();
  const revealed = receiver !== undefined;
  const s = scaleClasses[scale];

  useEffect(() => {
    if (revealed) {
      const playback = animate(
        reduce ? [...calmSequence, ...calmExtras] : [...fullSequence(revealGiftLayout), ...fullExtras],
      );
      return () => playback.stop();
    }
    if (reduce) return;
    const wiggle = animate(
      ".reveal-gift",
      { rotate: [0, -2.5, 2.5, -1.5, 1.5, 0] },
      { duration: 1.1, ease: "easeInOut", repeat: Infinity, repeatDelay: 1 },
    );
    return () => wiggle.stop();
  }, [animate, reduce, revealed]);

  const gift = (
    <div className={`relative aspect-square shrink-0 ${s.gift}`}>
      <Illustration name="reveal-gift" className="reveal-gift absolute inset-0 size-full" />
      {receiver ? (
        <div className="reveal-tag absolute inset-x-[6%] top-[22%] opacity-0 [perspective:1200px]">
          <div className="reveal-tag-inner relative [transform-style:preserve-3d]">
            <GiftTagFront className="w-full [backface-visibility:hidden]">
              <NameOnTag
                name={receiver.username}
                max={s.tagNameMax}
                forClassName={s.tagFor}
                className="reveal-name opacity-0"
              />
            </GiftTagFront>
            <GiftTagBack className="absolute inset-0 w-full [backface-visibility:hidden] [transform:rotateY(180deg)]" />
          </div>
        </div>
      ) : null}
    </div>
  );

  const seat = (
    <div className="grid">
      <EmptySeat scale={scale} className="present-before col-start-1 row-start-1" />
      {receiver ? (
        <Person person={receiver} caption="Receiving" scale={scale} className="reveal-after col-start-1 row-start-1 opacity-0" />
      ) : null}
    </div>
  );

  return (
    <div ref={scope} aria-hidden className={`flex w-full flex-col items-center text-center ${s.gap}`}>
      <p className={`font-semibold tracking-[0.14em] text-ink-2 uppercase ${s.small}`}>
        Pair {pairIndex + 1} of {pairCount}
      </p>
      <div className="grid justify-items-center">
        <h2 className={`present-before col-start-1 row-start-1 max-w-[20ch] font-display text-ink [text-wrap:balance] ${s.heading}`}>
          {giver.username}, you’re up
        </h2>
        {receiver ? (
          <h2
            className={`reveal-after col-start-1 row-start-1 max-w-[22ch] font-display text-ink opacity-0 [text-wrap:balance] ${s.heading}`}
          >
            {giver.username} <span className="text-berry">→</span> {receiver.username}
          </h2>
        ) : null}
      </div>

      {scale === "tv" ? (
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[4vw] px-[4vw]">
          <Person person={giver} caption="Giving" scale={scale} className="justify-self-end" />
          {gift}
          <div className="justify-self-start">{seat}</div>
        </div>
      ) : (
        <>
          {gift}
          <div className="flex items-start justify-center gap-3">
            <Person person={giver} caption="Giving" scale={scale} />
            <span className={`mt-[clamp(1.5rem,8vw,2.25rem)] text-ink-3 ${s.heading}`}>→</span>
            {seat}
          </div>
        </>
      )}
    </div>
  );
}

function Person({
  person,
  caption,
  scale,
  className = "",
}: {
  person: PersonDTO;
  caption: string;
  scale: PresentScale;
  className?: string;
}) {
  const s = scaleClasses[scale];
  return (
    <div className={`flex flex-col items-center gap-[0.35em] ${className}`}>
      <Avatar person={person} size="fluid" className={`${s.avatar} ring-[length:max(3px,0.4vh)] ring-surface`} />
      <p className={`mt-[0.3em] max-w-[12ch] font-display [overflow-wrap:anywhere] text-ink ${s.name}`}>{person.username}</p>
      <p className={`text-ink-2 ${s.small}`}>{caption}</p>
    </div>
  );
}

/** Where the receiver will sit: a dashed circle with a question mark. */
function EmptySeat({ scale, className = "" }: { scale: PresentScale; className?: string }) {
  const s = scaleClasses[scale];
  return (
    <div className={`flex flex-col items-center gap-[0.35em] ${className}`}>
      <span
        className={`@container grid place-items-center rounded-full border-[length:max(3px,0.35vh)] border-dashed border-ink-3/50 ${s.avatar}`}
      >
        <span className="font-display text-[length:42cqi] leading-none text-ink-3">?</span>
      </span>
      <p className={`mt-[0.3em] font-display text-ink-3 ${s.name}`}>Who?</p>
      <p className={`text-ink-2 ${s.small}`}>Receiving</p>
    </div>
  );
}
