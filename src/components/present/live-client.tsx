"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { LockedCard } from "@/components/present/locked-card";
import { PresentationStage } from "@/components/present/stage";
import { usePresentationPoll } from "@/components/present/use-presentation-poll";
import { ButtonLink } from "@/components/ui/button";
import type { PresentationDTO } from "@/features/presentation/contract";

/** -1 before the show starts. */
const stepOf = (dto: PresentationDTO) => (dto.state.kind === "LIVE" ? dto.state.step : -1);

function BackLink({ groupId }: { groupId: string }) {
  return (
    <Link
      href={`/groups/${groupId}`}
      className="pressable absolute top-[calc(var(--safe-top)+8px)] left-[max(8px,var(--safe-left))] z-10 inline-flex min-h-11 items-center gap-0.5 rounded-control pr-3 pl-1 text-body text-accent hover:bg-accent-tint/60"
    >
      <Icon name="chevron-left" className="size-[22px]" />
      Group
    </Link>
  );
}

function Problem({ title, body, href, label }: { title: string; body: string; href: string; label: string }) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-bg">
      <main className="mx-auto flex min-h-full max-w-[480px] flex-col items-center justify-center gap-4 px-5 pt-[calc(var(--safe-top)+24px)] pb-[calc(var(--safe-bottom)+24px)] text-center">
        <h1 className="font-display text-title text-ink">{title}</h1>
        <p className="max-w-[34ch] text-body text-ink-2">{body}</p>
        <ButtonLink href={href} variant="secondary" size="lg">
          {label}
        </ButtonLink>
      </main>
    </div>
  );
}

/**
 * A member's phone during the show: the same scenes as the big screen, at
 * phone scale, kept in step by polling. No controls and no sound. When the
 * show moves from the title to the first giver, the phone plays the
 * countdown too.
 */
export function LiveClient({ initial }: { initial: PresentationDTO }) {
  const groupId = initial.group.id;
  const { dto, problem, offline } = usePresentationPoll(groupId, initial);
  const [seenStep, setSeenStep] = useState(stepOf(initial));
  const [counting, setCounting] = useState(false);

  const step = stepOf(dto);
  if (step !== seenStep) {
    // Title (or not started) straight to the first giver: count down, as the big screen does.
    setCounting(seenStep <= 0 && step === 1);
    setSeenStep(step);
  }

  if (problem === "SIGNED_OUT") {
    return (
      <Problem
        title="You’ve been signed out"
        body="Sign in again to follow the show."
        href={`/sign-in?returnTo=${encodeURIComponent(`/live/${groupId}`)}`}
        label="Sign in"
      />
    );
  }
  if (problem === "NOT_FOUND") {
    return (
      <Problem
        title="This show isn’t available"
        body="The group may have been deleted, or you’re no longer in it."
        href="/"
        label="Back to your groups"
      />
    );
  }

  const { state, group } = dto;
  if (state.kind === "LOCKED") {
    return <LockedCard group={group} reason={state.reason} unlocksAt={state.unlocksAt} audience="member" />;
  }

  return (
    <PresentationStage
      dto={dto}
      scale="phone"
      countdown={counting}
      onCountdownDone={() => setCounting(false)}
      titleAction={
        <p className="flex items-center gap-2 text-body text-ink-2" role="status">
          <span className="relative flex size-2.5" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-berry opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2.5 rounded-full bg-berry" />
          </span>
          Waiting for {group.organizer.username} to start
        </p>
      }
      chrome={
        <>
          <BackLink groupId={groupId} />
          {offline ? (
            <p
              role="status"
              className="absolute top-[calc(var(--safe-top)+14px)] right-[max(16px,var(--safe-right))] z-10 rounded-full bg-fill px-3 py-1 text-footnote text-ink-2"
            >
              Reconnecting…
            </p>
          ) : null}
        </>
      }
    />
  );
}
