"use client";

import { useRef, type KeyboardEvent } from "react";
import { Icon } from "@/components/icon";

export type SegmentedOption<T extends string> = { value: T; label: string; icon?: string };

/**
 * A row of mutually exclusive choices (a radio group drawn as a segmented
 * control). Arrow keys move between options, as with native radios.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** Accessible name of the group. */
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={label} className="flex w-full rounded-control bg-fill p-1">
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`pressable inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-4px)] px-3 text-subhead font-semibold transition-colors ${
              selected ? "bg-surface text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]" : "text-ink-2 hover:text-ink"
            }`}
          >
            {option.icon ? <Icon name={option.icon} className="size-[1.1em] shrink-0" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
