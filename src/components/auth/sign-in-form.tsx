"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { spring } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { signInWithGoogle, signInWithMagicLink } from "@/features/auth/client";

/** Google (when configured) and an emailed sign-in link, with a check-your-email state. */
export function SignInForm({
  returnTo,
  googleEnabled,
  emailsPrintedToConsole,
}: {
  returnTo: string;
  googleEnabled: boolean;
  emailsPrintedToConsole: boolean;
}) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    const address = email.trim();
    if (!address) {
      setError("Enter your email address.");
      return;
    }
    setPending("email");
    setError(null);
    const result = await signInWithMagicLink(address, returnTo);
    setPending(null);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setSentTo(address);
  }

  async function google() {
    setPending("google");
    setError(null);
    const result = await signInWithGoogle(returnTo);
    // Only resolves when starting the redirect failed.
    setPending(null);
    if (!result.ok) setError(result.error.message);
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sentTo ? (
        <motion.section
          key="sent"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={spring.gentle}
          className="flex flex-col items-center gap-3 text-center"
          aria-live="polite"
        >
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-accent-tint text-accent">
            <Icon name="mail" className="size-7" />
          </span>
          <h2 className="font-display text-title text-ink">Check your email</h2>
          <p className="text-body text-ink-2">
            We sent a sign-in link to
            <strong className="block font-semibold [overflow-wrap:anywhere] text-ink">{sentTo}</strong>
            Open it on this device to continue.
          </p>
          {emailsPrintedToConsole ? (
            <p className="rounded-control bg-fill px-3 py-2 text-footnote text-ink-2">
              Running locally: no email is sent. The link is printed in the server console.
            </p>
          ) : (
            <p className="text-footnote text-ink-2">Nothing after a minute? Check your spam folder.</p>
          )}
          <Button variant="plain" onClick={() => setSentTo(null)} className="mt-2">
            Use a different email
          </Button>
        </motion.section>
      ) : (
        <motion.div
          key="form"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={spring.gentle}
          className="flex flex-col gap-4"
        >
          {googleEnabled ? (
            <>
              <button
                type="button"
                onClick={google}
                disabled={pending !== null}
                className="pressable inline-flex min-h-[50px] w-full items-center justify-center gap-3 rounded-control bg-surface px-5 text-headline text-ink ring-1 ring-separator hover:bg-fill/60 disabled:opacity-45"
              >
                <GoogleMark />
                {pending === "google" ? "Opening Google…" : "Continue with Google"}
              </button>
              <div className="flex items-center gap-3 text-footnote text-ink-2" aria-hidden>
                <span className="h-px flex-1 bg-separator" />
                or
                <span className="h-px flex-1 bg-separator" />
              </div>
            </>
          ) : null}
          <form onSubmit={sendLink} className="flex flex-col gap-3" noValidate>
            <TextField
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              error={error}
              hint="We’ll email you a link. No password needed."
            />
            <Button
              type="submit"
              size="lg"
              variant={googleEnabled ? "secondary" : "primary"}
              pending={pending === "email"}
              pendingLabel="Sending link…"
              disabled={pending === "google"}
            >
              Email me a sign-in link
            </Button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Google's "G" mark, drawn to its published colours (brand guidelines require the official mark). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
