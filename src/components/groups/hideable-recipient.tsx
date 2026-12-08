"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { GiftTag, NameOnTag } from "@/components/gift-tag";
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
          <AnimatePresence initial={false} mode="wait">
            {hidden ? (
              <motion.button
                key="hidden"
                type="button"
                onClick={toggle}
                aria-label="Show who you’re giving to"
                initial={{ rotateY: -90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: 90, opacity: 0 }}
                transition={spring.snappy}
                className="pressable block w-full rounded-tag"
              >
                <GiftTag className="w-full">
                  <span className="flex flex-col gap-1 text-left">
                    <span className="font-display text-title text-kraft-ink">Hidden</span>
                    <span className="text-subhead text-kraft-ink/80">Tap to show who you drew</span>
                  </span>
                </GiftTag>
              </motion.button>
            ) : (
              <motion.div
                key="shown"
                initial={{ rotateY: 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: -90, opacity: 0 }}
                transition={spring.snappy}
                className="relative"
              >
                <GiftTag className="w-full">
                  <NameOnTag name={recipient.username} />
                </GiftTag>
                <Avatar person={recipient} size="lg" className="absolute -right-1 -bottom-3 ring-4 ring-bg" />
              </motion.div>
            )}
          </AnimatePresence>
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
