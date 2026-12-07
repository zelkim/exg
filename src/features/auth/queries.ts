import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { emailsPrintedToConsole } from "@/lib/email";
import { env } from "@/lib/env";
import { getSessionUser } from "@/lib/session";
import { PATH_HEADER } from "@/proxy";
import type { AuthOptionsDTO, CurrentUserDTO, OnboardedUserDTO } from "./contract";

const withReturnTo = (path: string, returnTo?: string) =>
  returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
    ? `${path}?returnTo=${encodeURIComponent(returnTo)}`
    : path;

/** The page being requested (set by src/proxy.ts), used when no returnTo is given. */
const currentPath = async () => (await headers()).get(PATH_HEADER) ?? undefined;

/** The signed-in user, or null. Never redirects. */
export async function getCurrentUser(): Promise<CurrentUserDTO | null> {
  return getSessionUser();
}

/** Redirects to /sign-in?returnTo=<path> when signed out. */
export async function requireUser(returnTo?: string): Promise<CurrentUserDTO> {
  const user = await getSessionUser();
  if (!user) redirect(withReturnTo("/sign-in", returnTo ?? (await currentPath())));
  return user;
}

/**
 * Redirects to /sign-in when signed out and to /onboarding?returnTo=<path> when
 * the user has not picked a username yet. Use in the layout of every signed-in screen.
 */
export async function requireOnboardedUser(returnTo?: string): Promise<OnboardedUserDTO> {
  const user = await requireUser(returnTo);
  if (!user.onboarded || !user.username) redirect(withReturnTo("/onboarding", returnTo ?? (await currentPath())));
  return { id: user.id, email: user.email, username: user.username, avatarUrl: user.avatarUrl };
}

export async function getAuthOptions(): Promise<AuthOptionsDTO> {
  return { googleEnabled: env.googleEnabled, emailsPrintedToConsole: emailsPrintedToConsole() };
}
