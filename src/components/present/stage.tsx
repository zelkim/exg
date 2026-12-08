"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type MouseEventHandler, type ReactNode } from "react";
import { ChainStrip } from "@/components/present/chain-strip";
import { Countdown } from "@/components/present/countdown";
import { FinaleScene } from "@/components/present/finale-scene";
import { PairScene } from "@/components/present/pair-scene";
import type { PresentScale } from "@/components/present/scale";
import { TitleScene } from "@/components/present/title-scene";
import { FULL_TAG_FLIP_AT } from "@/components/reveal/sequences";
import type { PresentationDTO, PresentationScene } from "@/features/presentation/contract";

/** What the stage is showing, for keys, sound and announcements. */
export function sceneOf(dto: PresentationDTO): PresentationScene {
  return dto.state.kind === "LIVE" ? dto.state.scene : { kind: "TITLE" };
}

/** A sentence for screen readers describing the scene. */
export function announce(scene: PresentationScene): string {
  switch (scene.kind) {
    case "TITLE":
      return "";
    case "GIVER":
      return `${scene.giver.username}, you’re up.`;
    case "RECEIVER":
      return `${scene.giver.username} is giving to ${scene.receiver.username}.`;
    case "FINALE": {
      const links = scene.loop.map((p, i) => `${p.username} gives to ${scene.loop[(i + 1) % scene.loop.length].username}`);
      return `Everyone’s covered. ${links.join(", ")}.`;
    }
  }
}

/** Seconds into the RECEIVER scene when the tag shows the name (for the chime and the chain strip). */
export const tagShownAt = (reduce: boolean | null) => (reduce ? 0.4 : FULL_TAG_FLIP_AT);

/**
 * Renders one moment of a presentation full screen (the root layout's column
 * is escaped with `fixed inset-0`), at "tv" or "phone" scale. Scenes
 * cross-fade; the two steps of a pair share one scene so the gift that
 * wiggled for the giver is the one that unwraps. On the TV the loop so far
 * runs along the bottom.
 *
 * - `countdown`: show 3-2-1 instead of the scene; `onCountdownDone` ends it.
 * - `titleAction`: under the title card (Start, or "Waiting for …").
 * - `chrome`: overlaid at the top (presenter controls, a back link).
 */
export function PresentationStage({
  dto,
  scale,
  countdown = false,
  onCountdownDone,
  titleAction,
  chrome,
  className = "",
  onClick,
}: {
  dto: PresentationDTO;
  scale: PresentScale;
  countdown?: boolean;
  onCountdownDone?: () => void;
  titleAction?: ReactNode;
  chrome?: ReactNode;
  className?: string;
  onClick?: MouseEventHandler<HTMLDivElement>;
}) {
  const reduce = useReducedMotion();
  const scene = sceneOf(dto);

  // Stepping back from a pair's reveal to its giver remounts the pair, so the gift is wrapped again.
  const pairIndex = scene.kind === "GIVER" || scene.kind === "RECEIVER" ? scene.pairIndex : -1;
  const [track, setTrack] = useState({ kind: scene.kind, pairIndex, epoch: 0 });
  if (track.kind !== scene.kind || track.pairIndex !== pairIndex) {
    const back = track.kind === "RECEIVER" && scene.kind === "GIVER" && track.pairIndex === pairIndex;
    setTrack({ kind: scene.kind, pairIndex, epoch: track.epoch + (back ? 1 : 0) });
  }

  let key: string;
  let content: ReactNode;
  if (countdown) {
    key = "countdown";
    content = <Countdown scale={scale} onDone={() => onCountdownDone?.()} />;
  } else if (scene.kind === "TITLE") {
    key = "title";
    content = (
      <TitleScene group={dto.group} scale={scale}>
        {titleAction}
      </TitleScene>
    );
  } else if (scene.kind === "FINALE") {
    key = "finale";
    content = <FinaleScene loop={scene.loop} scale={scale} />;
  } else {
    key = `pair-${scene.pairIndex}-${track.epoch}`;
    content = (
      <PairScene
        pairIndex={scene.pairIndex}
        pairCount={dto.group.memberCount}
        giver={scene.giver}
        receiver={scene.kind === "RECEIVER" ? scene.receiver : undefined}
        scale={scale}
      />
    );
  }

  const showStrip =
    scale === "tv" && !countdown && dto.state.kind === "LIVE" && (scene.kind === "GIVER" || scene.kind === "RECEIVER");
  const tv = scale === "tv";

  return (
    <div
      className={`fixed inset-0 z-40 flex flex-col overflow-hidden bg-bg text-ink select-none ${className}`}
      onClick={onClick}
    >
      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={key}
            className={`absolute inset-0 ${tv ? "overflow-hidden" : "overflow-y-auto overscroll-contain"}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.9, 0.3, 1] }}
          >
            <div
              className={`flex min-h-full flex-col items-center justify-center ${
                tv
                  ? "px-[4vw] py-[clamp(4.5rem,9vh,9rem)]"
                  : "px-5 pt-[calc(var(--safe-top)+64px)] pb-[calc(var(--safe-bottom)+24px)]"
              }`}
            >
              {content}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {showStrip ? (
        <ChainStrip revealed={dto.state.kind === "LIVE" ? dto.state.revealed : []} holdNewest={scene.kind === "RECEIVER" ? tagShownAt(reduce) + 0.8 : 0} />
      ) : null}

      {chrome}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {countdown ? "Starting." : announce(scene)}
      </p>
    </div>
  );
}
