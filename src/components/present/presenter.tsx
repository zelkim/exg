"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { MobileWarning } from "@/components/present/mobile-warning";
import { PresenterControls } from "@/components/present/presenter-controls";
import { PresentationStage, sceneOf, tagShownAt } from "@/components/present/stage";
import { useSound } from "@/components/present/use-sound";
import { Icon } from "@/components/icon";
import { ConfirmSheet } from "@/components/ui/sheet";
import { goToStep, startPresentation } from "@/features/presentation/actions";
import type { PresentationDTO } from "@/features/presentation/contract";

const IDLE_MS = 3000;

function subscribeFullscreen(listener: () => void) {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else void document.documentElement.requestFullscreen?.().catch(() => {});
}

/** Space and Enter on a focused control belong to that control, not to "next". */
function isControl(target: EventTarget | null) {
  return target instanceof Element && target.closest("button, a, input, textarea, select, [role='button']") !== null;
}

/**
 * The organizer's big screen. Next: → Space Enter PageDown or a click
 * anywhere (PageDown/PageUp are what presentation clickers send). Previous:
 * ← PageUp. F toggles full screen, M mutes. The server holds the step: every
 * press asks for an absolute step (current ± 1), presses are ignored while one
 * is in flight, and the returned DTO is what shows. Start plays a 3-2-1
 * countdown while it starts the show and moves to the first giver.
 */
export function Presenter({ initial }: { initial: PresentationDTO }) {
  return (
    <MobileWarning liveHref={`/live/${initial.group.id}`}>
      <PresenterShow initial={initial} />
    </MobileWarning>
  );
}

function PresenterShow({ initial }: { initial: PresentationDTO }) {
  const groupId = initial.group.id;
  const [dto, setDto] = useState(initial);
  const [counting, setCounting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idle, setIdle] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [restartError, setRestartError] = useState<string | null>(null);
  const busy = useRef(false);
  const sound = useSound();
  const reduce = useReducedMotion();
  const fullscreen = useSyncExternalStore(subscribeFullscreen, () => document.fullscreenElement !== null, () => false);

  const state = dto.state;
  const step = state.kind === "LIVE" ? state.step : 0;
  const lastStep = state.kind === "LIVE" ? state.lastStep : 2 * dto.group.memberCount + 1;
  const atTitle = state.kind === "NOT_STARTED" || (state.kind === "LIVE" && state.step === 0);

  async function go(target: number) {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      const result = await goToStep({ groupId, step: target });
      if (result.ok) setDto(result.data);
      else setError(result.error.message);
    } catch {
      setError("Couldn’t reach the server. Check the connection and try again.");
    } finally {
      busy.current = false;
    }
  }

  /** From the title card: count down while the show starts and moves to the first giver. */
  async function begin() {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    setCounting(true);
    let failure: string | null = null;
    try {
      const started = state.kind === "NOT_STARTED" ? await startPresentation({ groupId }) : null;
      if (started && !started.ok) failure = started.error.message;
      else {
        const first = await goToStep({ groupId, step: 1 });
        if (first.ok) setDto(first.data);
        else failure = first.error.message;
      }
    } catch {
      failure = "Couldn’t start the show. Check the connection and try again.";
    } finally {
      busy.current = false;
    }
    if (failure) {
      setCounting(false);
      setError(failure);
    }
  }

  function next() {
    sound.unlock();
    if (busy.current || counting || state.kind === "LOCKED") return;
    if (atTitle) void begin();
    else if (step < lastStep) void go(step + 1);
  }

  function prev() {
    sound.unlock();
    if (busy.current || counting || state.kind !== "LIVE" || step === 0) return;
    void go(step - 1);
  }

  async function restart() {
    if (busy.current) return;
    busy.current = true;
    setRestarting(true);
    setRestartError(null);
    try {
      const result = await startPresentation({ groupId });
      if (!result.ok) {
        setRestartError(result.error.message);
        return;
      }
      setDto(result.data);
      setError(null);
      setConfirming(false);
    } catch {
      setRestartError("Couldn’t reach the server. Check the connection and try again.");
    } finally {
      busy.current = false;
      setRestarting(false);
    }
  }

  function exitFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (confirming || event.metaKey || event.ctrlKey || event.altKey) return;
    switch (event.key) {
      case "ArrowRight":
      case "PageDown":
        event.preventDefault();
        next();
        break;
      case " ":
      case "Enter":
        if (isControl(event.target)) return;
        event.preventDefault();
        next();
        break;
      case "ArrowLeft":
      case "PageUp":
        event.preventDefault();
        prev();
        break;
      case "f":
      case "F":
        if (event.repeat) return;
        toggleFullscreen();
        break;
      case "m":
      case "M":
        if (event.repeat) return;
        sound.unlock();
        sound.toggleMute();
        break;
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  // The control bar and cursor fade after a few seconds without the mouse moving.
  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    function wake() {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    }
    window.addEventListener("mousemove", wake);
    window.addEventListener("mousedown", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("mousedown", wake);
    };
  }, []);

  // Sound follows the scene: a drumroll while a giver waits, which stops on the chime as the tag
  // turns over; a flourish at the finale.
  const scene = sceneOf(dto);
  const soundKind = counting ? "COUNTDOWN" : scene.kind;
  const soundPair = scene.kind === "GIVER" || scene.kind === "RECEIVER" ? scene.pairIndex : -1;
  const { startDrumroll, stopDrumroll, chime, flourish } = sound;
  useEffect(() => {
    if (soundKind === "GIVER") {
      startDrumroll();
      return;
    }
    if (soundKind === "RECEIVER") {
      const timer = window.setTimeout(() => {
        stopDrumroll();
        chime();
      }, tagShownAt(reduce) * 1000);
      return () => window.clearTimeout(timer);
    }
    stopDrumroll();
    if (soundKind === "FINALE") {
      const timer = window.setTimeout(flourish, 350);
      return () => window.clearTimeout(timer);
    }
  }, [soundKind, soundPair, reduce, startDrumroll, stopDrumroll, chime, flourish]);

  const stepLabel = atTitle ? "Title" : step === lastStep ? "Finale" : `${step} / ${lastStep}`;

  return (
    <>
      <PresentationStage
        dto={dto}
        scale="tv"
        countdown={counting}
        onCountdownDone={() => setCounting(false)}
        className={idle ? "cursor-none" : ""}
        onClick={next}
        titleAction={
          <div className="flex flex-col items-center gap-[1.2vh]">
            <button
              type="button"
              className="pressable inline-flex min-h-[clamp(3.25rem,7vh,8rem)] items-center justify-center gap-[0.5em] rounded-full bg-accent px-[clamp(1.75rem,4vh,5rem)] text-[length:clamp(1.125rem,2.8vh,3.75rem)] font-semibold text-on-accent hover:brightness-110"
              onClick={(event) => {
                event.stopPropagation();
                next();
              }}
            >
              <Icon name="gift" className="size-[1.15em] shrink-0" />
              Start
            </button>
            <p className="text-[length:clamp(0.9375rem,1.9vh,2.5rem)] text-ink-2">
              Or press → or click anywhere. Phones follow along from the group page.
            </p>
          </div>
        }
        chrome={
          <>
            <PresenterControls
              hidden={idle}
              stepLabel={stepLabel}
              canPrev={state.kind === "LIVE" && step > 0 && !counting}
              canNext={!counting && (atTitle || step < lastStep)}
              onPrev={prev}
              onNext={next}
              muted={sound.muted}
              onToggleMute={() => {
                sound.unlock();
                sound.toggleMute();
              }}
              fullscreen={fullscreen}
              onToggleFullscreen={toggleFullscreen}
              canRestart={state.kind === "LIVE" && step > 0 && !counting}
              onRestart={() => {
                setRestartError(null);
                setConfirming(true);
              }}
              exitHref={`/groups/${groupId}`}
              onExit={exitFullscreen}
            />
            {error ? (
              <p
                role="alert"
                onClick={(event) => event.stopPropagation()}
                className="absolute bottom-[clamp(7rem,16vh,18rem)] left-1/2 z-10 max-w-[min(90vw,40rem)] -translate-x-1/2 rounded-control bg-surface px-4 py-3 text-center text-subhead text-danger shadow-[0_4px_24px_rgb(0_0_0/0.14)] ring-1 ring-separator"
              >
                {error}
              </p>
            ) : null}
          </>
        }
      />
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Restart the show?"
        message="Back to the title card. The loop starts again from someone new, and everyone’s phones follow along."
        confirmLabel="Restart"
        pendingLabel="Restarting…"
        onConfirm={restart}
        pending={restarting}
        error={restartError}
      />
    </>
  );
}
