"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Illustration } from "@/components/illustration";
import { Button, ButtonLink } from "@/components/ui/button";

const noop = () => () => {};

/** A touch device whose shorter side is under 768px: a phone, not a laptop on a TV. */
function isSmallTouchScreen() {
  return window.matchMedia("(pointer: coarse)").matches && Math.min(window.screen.width, window.screen.height) < 768;
}

/**
 * Presentation mode is built for a laptop driving a monitor or TV. Opened on
 * a phone, it first offers to follow along instead (the member view), or to
 * open anyway. Until the check has run on the device, a plain layer covers
 * the screen so neither the warning nor the show flashes.
 */
export function MobileWarning({ liveHref, children }: { liveHref: string; children: ReactNode }) {
  // null on the server and during hydration: we can't know the device yet.
  const small = useSyncExternalStore<boolean | null>(noop, isSmallTouchScreen, () => null);
  const [dismissed, setDismissed] = useState(false);

  if (small === null) return <div className="fixed inset-0 z-40 bg-bg" aria-busy="true" />;
  if (!small || dismissed) return children;

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-bg">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-warning-title"
        className="mx-auto flex min-h-full max-w-[480px] flex-col items-center justify-center gap-6 px-5 pt-[calc(var(--safe-top)+24px)] pb-[calc(var(--safe-bottom)+24px)] text-center"
      >
        <Illustration name="reveal-gift" className="size-40" />
        <div className="flex flex-col gap-2">
          <h1 id="mobile-warning-title" className="font-display text-title text-ink [text-wrap:balance]">
            Presentation mode is made for a laptop on a monitor or TV.
          </h1>
          <p className="text-body text-ink-2">
            Everyone else follows along on their phones. You can too, or run the show from here anyway.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2">
          <ButtonLink href={liveHref} size="lg" className="w-full">
            Follow along on this phone
          </ButtonLink>
          <Button variant="plain" size="lg" onClick={() => setDismissed(true)}>
            Open anyway
          </Button>
        </div>
      </div>
    </div>
  );
}
