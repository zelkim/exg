"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { TextField } from "@/components/ui/field";
import {
  USERNAME_HAS_LETTER,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
  normalizeUsername,
} from "@/features/auth/contract";
import { checkUsername } from "@/features/profile/actions";

export type UsernameStatus = "idle" | "checking" | "available" | "unavailable";

/** Mirrors the backend rules for instant feedback, then asks the server whether the name is free. */
function localProblem(value: string): string | null {
  if (value.length < USERNAME_MIN) return `At least ${USERNAME_MIN} characters.`;
  if (value.length > USERNAME_MAX) return `${USERNAME_MAX} characters at most.`;
  if (!USERNAME_PATTERN.test(value)) return "Use letters, numbers, spaces and . _ - ' &";
  if (!USERNAME_HAS_LETTER.test(value)) return "Include at least one letter or number.";
  return null;
}

/**
 * Username input with live availability. `current` is the name you already
 * have (it counts as available). Reports status so the form can gate submit.
 */
export function UsernameField({
  value,
  onChange,
  onStatus,
  current,
  serverError,
}: {
  value: string;
  onChange: (value: string) => void;
  onStatus: (status: UsernameStatus) => void;
  current?: string;
  serverError?: string | null;
}) {
  const [result, setResult] = useState<{ value: string; available: boolean; reason?: string } | null>(null);
  const trimmed = normalizeUsername(value);
  const unchanged = current !== undefined && trimmed.toLowerCase() === normalizeUsername(current).toLowerCase();
  const problem = trimmed && !unchanged ? localProblem(trimmed) : null;
  const needsCheck = Boolean(trimmed) && !unchanged && !problem;

  useEffect(() => {
    if (!needsCheck) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      const response = await checkUsername(trimmed);
      if (!active) return;
      setResult(
        response.ok
          ? { value: trimmed, ...response.data }
          : { value: trimmed, available: false, reason: response.error.message },
      );
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [trimmed, needsCheck]);

  const checked = result && result.value === trimmed ? result : null;
  const status: UsernameStatus = !trimmed
    ? "idle"
    : unchanged
      ? "available"
      : problem
        ? "unavailable"
        : !checked
          ? "checking"
          : checked.available
            ? "available"
            : "unavailable";

  useEffect(() => {
    onStatus(status);
  }, [status, onStatus]);

  const error = serverError ?? problem ?? (checked && !checked.available ? (checked.reason ?? "That username is taken.") : null);

  return (
    <TextField
      label="Username"
      name="username"
      autoComplete="nickname"
      autoCapitalize="words"
      autoCorrect="off"
      spellCheck={false}
      maxLength={USERNAME_MAX}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={error}
      hint={
        <span aria-live="polite" className="inline-flex items-center gap-1">
          {status === "checking" ? "Checking…" : null}
          {status === "available" && !unchanged ? (
            <>
              <Icon name="check" className="size-4 text-accent" />
              <span className="text-ink">{trimmed} is available</span>
            </>
          ) : null}
          {status === "idle" || unchanged
            ? `This is how people in your groups see you, so a nickname or your real name works. Up to ${USERNAME_MAX} characters; spaces are fine.`
            : null}
        </span>
      }
    />
  );
}
