import "server-only";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { cache } from "react";
import { getCurrentUserById } from "@/features/auth/service";
import type { CurrentUserDTO } from "@/features/auth/contract";
import { fail, type ActionResult } from "@/features/shared/result";
import { auth } from "./auth";

/** The signed-in user's id from the Better Auth session cookie. Deduped per request. */
export const getSessionUserId = cache(async (): Promise<string | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
});

export const getSessionUser = cache(async (): Promise<CurrentUserDTO | null> => {
  const userId = await getSessionUserId();
  return userId ? getCurrentUserById(userId) : null;
});

type Access = "signed-in" | "onboarded";

/**
 * Wraps a server action: resolves the signed-in user (never trusting ids from
 * the client), turns unexpected exceptions into an UNKNOWN ActionResult, and
 * revalidates the app's pages after a successful mutation.
 */
export async function runAction<T>(
  access: Access,
  work: (userId: string) => Promise<ActionResult<T>>,
  options: { revalidate?: "all" | "home" | false } = { revalidate: "all" },
): Promise<ActionResult<T>> {
  let result: ActionResult<T>;
  try {
    const user = await getSessionUser();
    if (!user) return fail("UNAUTHENTICATED", "Please sign in to continue.");
    if (access === "onboarded" && !user.onboarded) {
      return fail("FORBIDDEN", "Finish setting up your profile first.");
    }
    result = await work(user.id);
  } catch (error) {
    console.error("[action] unexpected error", error);
    return fail("UNKNOWN", "Something went wrong. Please try again.");
  }
  if (result.ok && options.revalidate === "all") revalidatePath("/", "layout");
  if (result.ok && options.revalidate === "home") revalidatePath("/");
  return result;
}
