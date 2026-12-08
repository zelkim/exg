"use client";

import { useAnimate, useReducedMotion, type AnimationPlaybackControls, type AnimationSequence } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GiftTag, NameOnTag } from "@/components/gift-tag";
import { GroupIcon } from "@/components/groups/group-icon";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Illustration } from "@/components/illustration";
import { revealGiftLayout } from "@/illustrations";
import type { PersonDTO } from "@/features/shared/types";
type GiftLayout = { tag: { x: number; y: number; width: number; height: number; rotate: number } };

// The live tag is 88% of the stage wide, 3:2, with its top at 22% of the stage.
const TAG_W = 0.88;
const TAG_TOP = 0.22;

/** Where the live tag starts so it lifts off exactly from the drawn tag. */
function tagStart({ tag }: GiftLayout) {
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

const part = (name: string) => `[data-part="${name}"]`;

/** Two to three seconds of anticipation, then the tag turns over to show the name. */
const fullSequence = (layout: GiftLayout): AnimationSequence => {
  const start = tagStart(layout);
  return [
  [".reveal-gift", { opacity: [0, 1], scale: [0.92, 1], y: [24, 0] }, { duration: 0.45, ease: [0.2, 0.9, 0.3, 1] }],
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
};

/** Reduced motion: the closed gift, a cross-fade to the named tag, then the content. Nothing travels. */
const calmSequence: AnimationSequence = [
  [".reveal-gift", { opacity: [0, 1] }, { duration: 0.3 }],
  [".reveal-gift", { opacity: 0 }, { duration: 0.4, at: 1.1 }],
  [".reveal-tag", { opacity: [0, 1] }, { duration: 0.4, at: 1.1 }],
  [".reveal-name", { opacity: [0, 1] }, { duration: 0.3, at: 1.3 }],
  [".reveal-after", { opacity: [0, 1] }, { duration: 0.4, at: 1.6 }],
];

/**
 * The signature moment. Plays once on the first open after the draw (and on
 * demand afterwards). Tap anywhere or press Skip to jump to the end; `onFinish`
 * runs when the sequence has reached its end, never before.
 */
export function Reveal({
  groupName,
  groupIcon,
  recipient,
  wishlist,
  onFinish,
  onClose,
}: {
  groupName: string;
  groupIcon: string;
  recipient: PersonDTO;
  wishlist: ReactNode;
  onFinish: () => void;
  onClose: () => void;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion();
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const [done, setDone] = useState(false);
  const doneButton = useRef<HTMLButtonElement>(null);
  const doneAt = useRef(0);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    const playback = animate(reduce ? calmSequence : fullSequence(revealGiftLayout));
    controls.current = playback;
    let cancelled = false;
    playback.then(() => {
      if (cancelled) return;
      doneAt.current = performance.now();
      setDone(true);
      onFinishRef.current();
    });
    return () => {
      cancelled = true;
      playback.stop();
    };
  }, [animate, reduce]);

  useEffect(() => {
    if (done) doneButton.current?.focus({ preventScroll: true });
  }, [done]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (done) {
        // Ignore the tail of the key press that skipped to the end.
        if (event.key === "Escape" && !event.repeat && performance.now() - doneAt.current > 400) onClose();
        return;
      }
      if (event.key === "Escape" || event.key === " " || event.key === "Enter") {
        event.preventDefault();
        controls.current?.complete();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [done, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Your Secret Santa draw for ${groupName}`}
      className="fixed inset-0 z-50 overflow-y-auto bg-bg"
      onClick={() => {
        if (!done) controls.current?.complete();
      }}
    >
      <div ref={scope} className="mx-auto flex min-h-full max-w-[480px] flex-col px-5 pt-[calc(var(--safe-top)+12px)] pb-[calc(var(--safe-bottom)+24px)]">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-subhead text-ink-2">
            <GroupIcon icon={groupIcon} className="size-7" />
            <span className="truncate">{groupName}</span>
          </p>
          {done ? null : (
            <Button variant="plain" className="px-3" onClick={() => controls.current?.complete()}>
              Skip
            </Button>
          )}
        </div>

        <p className="mt-2 text-center font-display text-title text-ink">
          {done ? "You’re giving to" : "Names are drawn"}
        </p>

        <div aria-hidden className="relative mx-auto mt-2 aspect-square w-full max-w-[340px]">
          <Illustration name="reveal-gift" className="reveal-gift absolute inset-0 size-full" />
          <div className="reveal-tag absolute inset-x-[6%] top-[22%] opacity-0 [perspective:1200px]">
            <div className="reveal-tag-inner relative [transform-style:preserve-3d]">
              <GiftTag className="w-full [backface-visibility:hidden]">
                <NameOnTag name={recipient.username} className="reveal-name opacity-0" />
              </GiftTag>
              <GiftTag className="absolute inset-0 w-full [backface-visibility:hidden] [transform:rotateY(180deg)]" />
            </div>
          </div>
        </div>

        <p className="sr-only" aria-live="assertive">
          {done ? `You’re giving a gift to ${recipient.username}.` : "Opening your gift. Press Escape to skip."}
        </p>

        <div className="reveal-after flex flex-col gap-6 opacity-0" onClick={(event) => event.stopPropagation()}>
          <div className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-[var(--shadow-card)]">
            <Avatar person={recipient} size="lg" />
            <div className="flex min-w-0 flex-col">
              <p className="truncate text-headline text-ink">{recipient.username}</p>
              <p className="text-subhead text-ink-2">Keep it to yourself. Only you know who you drew.</p>
            </div>
          </div>
          <section aria-label={`${recipient.username}’s wishlist`} className="flex flex-col gap-2">
            <h2 className="px-1 text-footnote font-semibold tracking-wide text-ink-2 uppercase">
              {recipient.username}’s wishlist
            </h2>
            {wishlist}
          </section>
          <Button ref={doneButton} size="lg" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
