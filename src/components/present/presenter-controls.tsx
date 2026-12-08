"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/icon";
import { EnterFullscreenGlyph, ExitFullscreenGlyph, SoundOffGlyph, SoundOnGlyph } from "@/components/present/icons";

function BarButton({
  label,
  shortcut,
  keys,
  children,
  ...rest
}: { label: string; shortcut?: string; keys?: string; children: ReactNode } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-keyshortcuts={keys}
      title={shortcut ? `${label} (${shortcut})` : label}
      className="pressable inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[22px] text-ink-2 hover:bg-fill hover:text-ink disabled:opacity-45"
      {...rest}
    >
      {children}
    </button>
  );
}

const Divider = () => <span aria-hidden className="mx-1 h-6 w-px bg-separator" />;

/**
 * The organizer's small control bar at the top of the big screen. It fades
 * away with the cursor (`hidden`) and comes back on mouse move or keyboard
 * focus. Every control has a key too: ← → F M.
 */
export function PresenterControls({
  hidden,
  stepLabel,
  canPrev,
  canNext,
  onPrev,
  onNext,
  muted,
  onToggleMute,
  fullscreen,
  onToggleFullscreen,
  canRestart,
  onRestart,
  exitHref,
  onExit,
}: {
  hidden: boolean;
  stepLabel: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  muted: boolean;
  onToggleMute: () => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  canRestart: boolean;
  onRestart: () => void;
  exitHref: string;
  onExit: () => void;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Presentation controls"
      onClick={(event) => event.stopPropagation()}
      className={`absolute top-[calc(var(--safe-top)+clamp(0.75rem,2vh,2rem))] left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full bg-surface/95 p-1 shadow-[0_4px_24px_rgb(0_0_0/0.14)] ring-1 ring-separator backdrop-blur transition-opacity duration-300 focus-within:pointer-events-auto focus-within:opacity-100 ${
        hidden ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <Link
        href={exitHref}
        onClick={onExit}
        className="pressable inline-flex min-h-11 items-center gap-1 rounded-full pr-4 pl-3 text-headline text-accent hover:bg-accent-tint/60"
      >
        <Icon name="close" className="size-[20px]" />
        Exit
      </Link>
      <Divider />
      <BarButton label="Previous" shortcut="←" keys="ArrowLeft PageUp" onClick={onPrev} disabled={!canPrev}>
        <Icon name="chevron-left" />
      </BarButton>
      <span className="min-w-[4.5rem] px-1 text-center text-subhead font-semibold text-ink tabular-nums" aria-live="off">
        {stepLabel}
      </span>
      <BarButton label="Next" shortcut="→" keys="ArrowRight PageDown Space Enter" onClick={onNext} disabled={!canNext}>
        <Icon name="chevron-right" />
      </BarButton>
      <Divider />
      <BarButton label="Mute" shortcut="M" keys="M" aria-pressed={muted} onClick={onToggleMute}>
        {muted ? <SoundOffGlyph /> : <SoundOnGlyph />}
      </BarButton>
      <BarButton
        label="Full screen"
        shortcut="F"
        keys="F"
        aria-pressed={fullscreen}
        onClick={onToggleFullscreen}
      >
        {fullscreen ? <ExitFullscreenGlyph /> : <EnterFullscreenGlyph />}
      </BarButton>
      <BarButton label="Restart" onClick={onRestart} disabled={!canRestart}>
        <Icon name="refresh" />
      </BarButton>
    </div>
  );
}
