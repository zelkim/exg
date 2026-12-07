// Client-side sign-in helpers, so screens never touch the auth library directly.
"use client";

import { createAuthClient } from "better-auth/client";
import { magicLinkClient } from "better-auth/client/plugins";
import { fail, okVoid, type ActionResult } from "@/features/shared/result";

const authClient = createAuthClient({ plugins: [magicLinkClient()] });

const safePath = (path: string) => (path.startsWith("/") && !path.startsWith("//") ? path : "/");

function toFailure(error: { status?: number; message?: string } | null): ActionResult<never> {
  if (error?.status === 429) return fail("RATE_LIMITED", "Too many attempts. Wait a minute and try again.");
  if (error?.status === 400) return fail("VALIDATION", "Enter a valid email address.");
  return fail("UPSTREAM", "We couldn't reach the sign-in service. Try again.");
}

/**
 * Emails a sign-in link. On success show the "check your email" state.
 * `returnTo` is an app path to land on after signing in (default "/").
 * A failed or expired link lands on /sign-in?error=<CODE>.
 */
export async function signInWithMagicLink(email: string, returnTo = "/"): Promise<ActionResult> {
  const trimmed = email.trim();
  if (!/^\S+@\S+\.\S+$/.test(trimmed)) return fail("VALIDATION", "Enter a valid email address.");
  try {
    const { error } = await authClient.signIn.magicLink({
      email: trimmed,
      callbackURL: safePath(returnTo),
      errorCallbackURL: "/sign-in",
    });
    return error ? toFailure(error) : okVoid();
  } catch {
    return toFailure(null);
  }
}

/** Starts the Google redirect. Only resolves if starting it failed. */
export async function signInWithGoogle(returnTo = "/"): Promise<ActionResult> {
  try {
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: safePath(returnTo),
      errorCallbackURL: "/sign-in",
    });
    return error ? toFailure(error) : okVoid();
  } catch {
    return toFailure(null);
  }
}

/** Signs out. The caller navigates to /sign-in afterwards. */
export async function signOut(): Promise<ActionResult> {
  try {
    const { error } = await authClient.signOut();
    return error ? toFailure(error) : okVoid();
  } catch {
    return toFailure(null);
  }
}
