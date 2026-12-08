"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { GiftTagBack, GiftTagFront, NameOnTag } from "@/components/gift-tag";
import { HIDE_RECIPIENT_COOKIE } from "@/components/groups/hide-recipient-cookie";
import { Icon } from "@/components/icon";
import { spring } from "@/components/motion";
import { Avatar } from "@/components/ui/avatar";
import type { PersonDTO } from "@/features/shared/types";


function remember(hidden: boolean) {
  document.cookie = hidden
    ? `${HIDE_RECIPIENT_COOKIE}=1; path=/; max-age=31536000; samesite=lax`
    : `${HIDE_RECIPIENT_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/**
 * Who you drew, on the gift tag the reveal turned over, with their wishlist
 * below. Hide turns the tag face down and folds the wishlist away, for when
 * someone is looking over your shoulder; tap the tag or Show to bring it back.
 * The choice is remembered on this device for every group.
 */
export function HideableRecipient({
  recipient,
  initialHidden,
  wishlist,
}: {
  recipient: PersonDTO;
  initialHidden: boolean;
  /** The wishlist section, with its own heading. Hidden along with the name. */
  wishlist: ReactNode;
}) {
  const [hidden, setHidden] = useState(initialHidden);
  const reduce = useReducedMotion();

  function toggle() {
    setHidden((was) => {
      remember(!was);
      return !was;
    });
  }

  return (
    <>
      <section aria-labelledby="recipient-heading" className="flex flex-col items-center gap-3">
        <div className="flex w-full items-center justify-between gap-3 px-1">
          <h2 id="recipient-heading" className="text-footnote font-semibold tracking-wide text-ink-2 uppercase">
            Who you’re giving to
          </h2>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={hidden}
            className="pressable -mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-subhead font-semibold text-accent hover:bg-accent-tint/60"
          >
            <Icon name={hidden ? "eye" : "eye-off"} className="size-[1.15em]" />
            {hidden ? "Show" : "Hide"}
          </button>
        </div>

        <div className="relative w-full max-w-[340px] [perspective:1200px]">
          {/* One tag, two faces. Hide and Show turn it over. */}
          <motion.div
            initial={false}
            animate={{ rotateY: hidden ? 180 : 0 }}
            transition={reduce ? { duration: 0 } : spring.reveal}
            className="relative [transform-style:preserve-3d]"
          >
            {/*
              Every descendant gets backface-visibility too: Safari draws children
              with their own layer (the avatar's picture) through a parent's hidden
              back face, mirrored, which gave the person away.
            */}
            <div
              className="relative [backface-visibility:hidden] [&_*]:[backface-visibility:hidden]"
              aria-hidden={hidden}
              inert={hidden}
            >
              <GiftTagFront className="w-full">
                <NameOnTag name={recipient.username} />
                <span className="mt-2 w-full border-t border-dashed border-kraft-ink/30 pt-1.5 text-footnote text-kraft-ink/80">
                  From your Secret Santa
                </span>
              </GiftTagFront>
              {/* Belt and braces: the picture also fades out while the tag is face down. */}
              <motion.div
                initial={false}
                animate={{ opacity: hidden ? 0 : 1 }}
                transition={{ duration: reduce ? 0 : 0.15, delay: hidden || reduce ? 0 : 0.2 }}
                className="absolute -right-1 -bottom-3"
              >
                <Avatar person={recipient} size="lg" className="ring-4 ring-bg" />
              </motion.div>
            </div>
            {/*
              The face-down side. The 180° turn lives on this wrapper, not on the
              pressable button: the press effect sets its own transform, which
              would replace the turn and show the back mirrored while held.
            */}
            <div
              aria-hidden={!hidden}
              inert={!hidden}
              className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] [&_*]:[backface-visibility:hidden]"
            >
              <button
                type="button"
                onClick={toggle}
                aria-label="Show who you’re giving to"
                className="pressable block w-full rounded-tag"
              >
                <GiftTagBack className="w-full">
                  <span className="font-display text-title leading-tight">No peeking</span>
                  <span className="text-footnote opacity-85">Tap to see who you drew</span>
                </GiftTagBack>
              </button>
            </div>
          </motion.div>
        </div>
        <p className="mt-2 text-center text-subhead text-ink-2" aria-live="polite">
          {hidden
            ? "Their name and wishlist are hidden on this device."
            : "Keep it to yourself. Only you know who you drew."}
        </p>
      </section>
      {hidden ? null : wishlist}
    </>
  );
}
