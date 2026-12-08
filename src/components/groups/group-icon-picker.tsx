"use client";

import { useEffect, useRef } from "react";
import { GroupIcon } from "@/components/groups/group-icon";
import { Sheet } from "@/components/ui/sheet";
import {
  DEFAULT_GROUP_ICON,
  defaultGroupIcon,
  groupIconEntry,
  groupIconSets,
  type GroupIconEntry,
} from "@/illustrations/groups/manifest";

/** The group's current icon in the form. Opens the picker; the parent owns the sheet. */
export function GroupIconButton({ value, onOpen }: { value: string; onOpen: () => void }) {
  const entry = groupIconEntry(value);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Group icon: ${entry.name}. Choose a different icon`}
      className="pressable flex flex-col items-center gap-2 self-center rounded-card px-4 pt-1 pb-2 hover:bg-fill/60"
    >
      <GroupIcon icon={entry.slug} className="size-24" />
      <span className="flex flex-col items-center">
        <span className="text-footnote text-ink-2">{entry.name}</span>
        <span className="text-subhead font-semibold text-accent">
          {entry.slug === DEFAULT_GROUP_ICON ? "Choose an icon" : "Change icon"}
        </span>
      </span>
    </button>
  );
}

/**
 * Every group icon, by set. Tapping one picks it and closes the sheet. Opens
 * scrolled to the current pick.
 */
export function GroupIconSheet({
  open,
  onClose,
  value,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  value: string;
  onPick: (slug: string) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  const current = groupIconEntry(value).slug;

  useEffect(() => {
    if (!open) return;
    // The sheet mounts on the next frame; wait for it before scrolling.
    const frame = requestAnimationFrame(() => selectedRef.current?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  function option(entry: GroupIconEntry) {
    const selected = entry.slug === current;
    return (
      <li key={entry.slug}>
        <button
          ref={selected ? selectedRef : undefined}
          type="button"
          aria-pressed={selected}
          onClick={() => {
            onPick(entry.slug);
            onClose();
          }}
          className="pressable flex h-full w-full flex-col items-center gap-1.5 rounded-card px-1 pt-2 pb-2.5 text-center hover:bg-fill/60"
        >
          <GroupIcon icon={entry.slug} ground={selected ? "selected" : "soft"} className="size-16" />
          {/* The pick wears the app's gift tag: its name set on kraft. */}
          <span
            className={`text-footnote leading-tight font-semibold ${
              selected
                ? "bg-kraft py-0.5 pr-2 pl-3 text-kraft-ink [clip-path:polygon(7px_0,100%_0,100%_100%,7px_100%,0_50%)]"
                : "text-ink"
            }`}
          >
            {entry.name}
          </span>
          <span className="text-caption text-ink-2">{entry.label}</span>
        </button>
      </li>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title="Group icon" size="large" initialFocus={selectedRef}>
      <div className="flex flex-col gap-6 pt-1">
        <p className="text-subhead text-ink-2">Pick the one that fits your group. Everyone in it sees the same icon.</p>
        <ul className="grid grid-cols-3 gap-x-1 gap-y-2">{option(defaultGroupIcon)}</ul>
        {groupIconSets.map((set) => (
          <section key={set.key} aria-labelledby={`icon-set-${set.key}`} className="flex flex-col gap-2">
            <div className="px-1">
              <h3 id={`icon-set-${set.key}`} className="font-display text-title text-ink">
                {set.title}
              </h3>
              <p className="text-footnote text-ink-2">{set.about}</p>
            </div>
            <ul className="grid grid-cols-3 gap-x-1 gap-y-2">{set.icons.map(option)}</ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
