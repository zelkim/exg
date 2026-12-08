"use client";

import { useAnimate, useReducedMotion, type AnimationPlaybackControls, type AnimationSequence } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GiftTagBack, GiftTagFront, NameOnTag } from "@/components/gift-tag";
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

/** About two seconds of anticipation, then the tag turns over to show the name. */
const fullSequence = (layout: GiftLayout): AnimationSequence => {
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

/** Reduced motion: the closed gift cross-fades to the named tag, then the content. Nothing travels. */
const calmSequence: AnimationSequence = [
  [".reveal-gift", { opacity: 0 }, { duration: 0.4, at: 0.3 }],
  [".reveal-tag", { opacity: [0, 1] }, { duration: 0.4, at: 0.3 }],
  [".reveal-name", { opacity: [0, 1] }, { duration: 0.3, at: 0.5 }],
  [".reveal-after", { opacity: [0, 1] }, { duration: 0.4, at: 0.8 }],
];

/** The closed gift settling in while it waits to be opened. */
const arrive: AnimationSequence = [
  [".reveal-gift", { opacity: [0, 1], scale: [0.92, 1], y: [24, 0] }, { duration: 0.45, ease: [0.2, 0.9, 0.3, 1] }],
  [".reveal-gate", { opacity: [0, 1], y: [12, 0] }, { duration: 0.35, at: 0.25 }],
];
const arriveCalm: AnimationSequence = [
  [".reveal-gift", { opacity: [0, 1] }, { duration: 0.3 }],
  [".reveal-gate", { opacity: [0, 1] }, { duration: 0.3, at: 0.1 }],
];

/**
 * The signature moment, on the first open after the draw (and on demand
 * afterwards). It waits on the wrapped gift until the person taps to reveal it,
 * so they can step away from anyone beside them first; "Not now" leaves
 * without opening. Once playing, tap anywhere or press Skip to jump to the
 * end. `onFinish` runs when the sequence has reached its end, never before.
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
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const doneButton = useRef<HTMLButtonElement>(null);
  const doneAt = useRef(0);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    const playback = animate(reduce ? arriveCalm : arrive);
    openButton.current?.focus({ preventScroll: true });
    return () => playback.stop();
  }, [animate, reduce]);

  useEffect(() => {
    if (!started) return;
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
  }, [animate, reduce, started]);

  useEffect(() => {
    if (done) doneButton.current?.focus({ preventScroll: true });
  }, [done]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!started) {
        // Enter and Space reach the focused Open button by themselves.
        if (event.key === "Escape") onClose();
        return;
      }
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
  }, [started, done, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Your Secret Santa draw for ${groupName}`}
      className="fixed inset-0 z-50 overflow-y-auto bg-bg"
      onClick={() => {
        if (!started) setStarted(true);
        else if (!done) controls.current?.complete();
      }}
    >
      <div ref={scope} className="mx-auto flex min-h-full max-w-[480px] flex-col px-5 pt-[calc(var(--safe-top)+12px)] pb-[calc(var(--safe-bottom)+24px)]">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-subhead text-ink-2">
            <GroupIcon icon={groupIcon} className="size-7" />
            <span className="truncate">{groupName}</span>
          </p>
          {started && !done ? (
            <Button variant="plain" className="px-3" onClick={() => controls.current?.complete()}>
              Skip
            </Button>
          ) : null}
        </div>

        <p className="mt-2 text-center font-display text-title text-ink">
          {done ? "You’re giving to" : "Names are drawn"}
        </p>

        <div aria-hidden className={`relative mx-auto mt-2 aspect-square w-full max-w-[340px] ${started ? "" : "cursor-pointer"}`}>
          <Illustration name="reveal-gift" className="reveal-gift absolute inset-0 size-full opacity-0" />
          <div className="reveal-tag absolute inset-x-[6%] top-[22%] opacity-0 [perspective:1200px]">
            <div className="reveal-tag-inner relative [transform-style:preserve-3d]">
              <GiftTagFront className="w-full [backface-visibility:hidden]">
                <NameOnTag name={recipient.username} className="reveal-name opacity-0" />
              </GiftTagFront>
              <GiftTagBack className="absolute inset-0 w-full [backface-visibility:hidden] [transform:rotateY(180deg)]" />
            </div>
          </div>
        </div>

        <p className="sr-only" aria-live="assertive">
          {done
            ? `You’re giving a gift to ${recipient.username}.`
            : started
              ? "Revealing who you got. Press Escape to skip."
              : ""}
        </p>

        {started ? null : (
          <div className="reveal-gate flex flex-col items-center gap-4 text-center opacity-0">
            <div className="flex flex-col gap-1">
              <p className="text-headline text-ink">Your draw is ready</p>
              <p className="max-w-[30ch] text-subhead text-ink-2">
                Make sure nobody is peeking over your shoulder, then reveal who you got.
              </p>
            </div>
            <div className="flex w-full flex-col gap-1">
              <Button
                ref={openButton}
                size="lg"
                icon="gift"
                onClick={(event) => {
                  event.stopPropagation();
                  setStarted(true);
                }}
              >
                See who you got
              </Button>
              <Button
                variant="plain"
                onClick={(event) => {
                  event.stopPropagation();
                  onClose();
                }}
              >
                Not now
              </Button>
            </div>
          </div>
        )}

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
