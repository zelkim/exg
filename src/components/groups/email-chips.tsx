"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { Icon } from "@/components/icon";
import { spring } from "@/components/motion";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

/** Pulls addresses out of anything pasted: lists, "Name <a@b.c>" entries, spreadsheet columns. */
function extract(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map((part) => part.replace(/^<|>$/g, "").replace(/^mailto:/i, "").trim())
    .filter(Boolean);
}

/**
 * Multi-entry email field. Enter, comma, space or Tab turn the typed text into
 * a chip; pasting a list adds every address in it; Backspace in an empty field
 * removes the last chip. Invalid text stays in the field with a message.
 */
export function EmailChips({
  label,
  emails,
  onChange,
  max,
  exclude = [],
  error,
  hint,
  onDraftChange,
  onLimit,
}: {
  label: string;
  emails: string[];
  onChange: (emails: string[]) => void;
  max: number;
  /** Addresses that can't be added (e.g. your own), lower-case. */
  exclude?: string[];
  error?: string | null;
  hint?: string;
  /** Text still in the field that hasn't become a chip, so a form can refuse to drop it. */
  onDraftChange?: (draft: string) => void;
  /** Called with how many valid addresses were left out because `max` was reached. */
  onLimit?: (leftOut: number) => void;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraftState] = useState("");
  const setDraft = (value: string) => {
    setDraftState(value);
    onDraftChange?.(value);
  };
  const [problem, setProblem] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  /** Adds the valid addresses up to `max`; returns the entries that aren't addresses. */
  function add(candidates: string[]): string[] {
    const next = [...emails];
    const rejected: string[] = [];
    const leftOut = new Set<string>();
    let added = 0;
    for (const raw of candidates) {
      const email = raw.toLowerCase();
      if (!EMAIL.test(email)) {
        rejected.push(raw);
        continue;
      }
      if (exclude.includes(email) || next.includes(email)) continue;
      if (next.length >= max) {
        leftOut.add(email);
        continue;
      }
      next.push(email);
      added += 1;
    }
    if (added > 0) {
      onChange(next);
      setAnnouncement(added === 1 ? `Added ${next[next.length - 1]}` : `Added ${added} people`);
    }
    if (leftOut.size > 0) onLimit?.(leftOut.size);
    setProblem(
      leftOut.size > 0
        ? `You can invite up to ${max} people at a time, so ${leftOut.size} ${leftOut.size === 1 ? "was" : "were"} left out.`
        : null,
    );
    return rejected;
  }

  function commit() {
    const parts = extract(draft);
    if (parts.length === 0) return true;
    const rejected = add(parts);
    setDraft(rejected.join(" "));
    if (rejected.length) setProblem(`“${rejected[0]}” doesn’t look like an email address. Check it and press Enter.`);
    return rejected.length === 0;
  }

  // Separators typed on any keyboard (including mobile ones that send no key events) commit what came before.
  function onType(value: string) {
    setProblem(null);
    if (!/[\s,;]/.test(value)) {
      setDraft(value);
      return;
    }
    const endsWithSeparator = /[\s,;]$/.test(value);
    const parts = extract(value);
    const rest = endsWithSeparator ? "" : (parts.pop() ?? "");
    const rejected = add(parts);
    setDraft([...rejected, rest].filter(Boolean).join(" "));
    if (rejected.length) setProblem(`“${rejected[0]}” doesn’t look like an email address. Fix or delete it.`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      if (draft.trim()) {
        event.preventDefault();
        commit();
      }
    } else if (event.key === "Tab" && draft.trim()) {
      if (!commit()) event.preventDefault();
    } else if (event.key === "Backspace" && !draft && emails.length) {
      const removed = emails[emails.length - 1];
      onChange(emails.slice(0, -1));
      setAnnouncement(`Removed ${removed}`);
    }
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text");
    const parts = extract(text);
    if (parts.length < 2 && !/[\s,;]/.test(text.trim())) return; // a single address: let it paste normally
    event.preventDefault();
    const rejected = add(parts);
    setDraft(rejected.join(" "));
    if (rejected.length) setProblem(`${rejected.length} entries didn’t look like email addresses. Fix or delete them.`);
  }

  function remove(email: string) {
    onChange(emails.filter((e) => e !== email));
    setAnnouncement(`Removed ${email}`);
    inputRef.current?.focus();
  }

  const message = problem ?? error;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-subhead font-semibold text-ink">
        {label}
      </label>
      <div
        className={`flex min-h-12 flex-wrap items-center gap-1.5 rounded-control bg-surface p-2 ring-1 transition-shadow focus-within:ring-2 focus-within:ring-accent ${
          message ? "ring-danger" : "ring-separator"
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        <ul className="contents" aria-label="People to invite">
          <AnimatePresence initial={false}>
            {emails.map((email) => (
              <motion.li
                key={email}
                layout
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={spring.snappy}
                className="flex max-w-full items-center gap-0.5 rounded-full bg-accent-tint py-0.5 pr-0.5 pl-3 text-subhead text-ink"
              >
                <span className="truncate">{email}</span>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    remove(email);
                  }}
                  aria-label={`Remove ${email}`}
                  className="relative inline-flex size-7 shrink-0 items-center justify-center rounded-full text-ink-2 before:absolute before:-inset-2 before:content-[''] hover:bg-surface"
                >
                  <Icon name="close" className="size-4" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="enter"
          value={draft}
          placeholder={emails.length ? "Add another" : "name@example.com"}
          onChange={(event) => onType(event.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={() => commit()}
          aria-invalid={message ? true : undefined}
          aria-describedby={`${id}-msg`}
          className="min-h-9 min-w-[12ch] flex-1 bg-transparent px-1.5 text-body text-ink outline-none focus-visible:outline-none"
        />
      </div>
      <p id={`${id}-msg`} className={`text-footnote ${message ? "text-danger" : "text-ink-2"}`}>
        {message ?? hint}
      </p>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
