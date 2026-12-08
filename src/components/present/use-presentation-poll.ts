"use client";

import { useEffect, useRef, useState } from "react";
import type { PresentationDTO } from "@/features/presentation/contract";

const INTERVAL_MS = 1000;
/** Failed fetches in a row before the phone says it is reconnecting. */
const OFFLINE_AFTER = 3;

export type PollProblem = "SIGNED_OUT" | "NOT_FOUND" | null;

/** What a re-render depends on: the state's kind and, while live, its version. */
function stateKey(dto: PresentationDTO): string {
  const { state } = dto;
  if (state.kind === "LIVE") return `LIVE:${state.version}`;
  if (state.kind === "LOCKED") return `LOCKED:${state.reason}:${state.unlocksAt ?? ""}`;
  return state.kind;
}

/**
 * Members' phones follow the big screen by asking for the presentation about
 * once a second while the page is visible. Polling pauses while the tab is
 * hidden and catches up as soon as it is shown again. The last good DTO is
 * kept through network blips; it only changes (and re-renders) when the step
 * or state actually changes.
 */
export function usePresentationPoll(groupId: string, initial: PresentationDTO) {
  const [dto, setDto] = useState(initial);
  const [problem, setProblem] = useState<PollProblem>(null);
  const [offline, setOffline] = useState(false);
  const lastKey = useRef(stateKey(initial));

  useEffect(() => {
    const url = `/api/groups/${encodeURIComponent(groupId)}/presentation`;
    let stopped = false;
    let running = false;
    let timer: number | undefined;
    let failures = 0;
    let controller: AbortController | null = null;

    function schedule() {
      window.clearTimeout(timer);
      if (stopped || document.hidden) return;
      timer = window.setTimeout(tick, INTERVAL_MS);
    }

    async function tick() {
      if (stopped || running || document.hidden) return;
      running = true;
      controller = new AbortController();
      try {
        const response = await fetch(url, {
          cache: "no-store",
          headers: { accept: "application/json" },
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 404) {
          setProblem(response.status === 401 ? "SIGNED_OUT" : "NOT_FOUND");
          stopped = true;
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const next = (await response.json()) as PresentationDTO;
        failures = 0;
        setOffline(false);
        const key = stateKey(next);
        if (key !== lastKey.current) {
          lastKey.current = key;
          setDto(next);
        }
      } catch {
        if (stopped) return;
        failures += 1;
        if (failures >= OFFLINE_AFTER) setOffline(true);
      } finally {
        running = false;
        controller = null;
        schedule();
      }
    }

    function onVisibility() {
      window.clearTimeout(timer);
      if (!document.hidden) void tick();
    }

    schedule();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [groupId]);

  return { dto, problem, offline };
}
