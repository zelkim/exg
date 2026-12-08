import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { safeReturnTo } from "@/components/format";
import { USERNAME_MAX, normalizeUsername } from "@/features/auth/contract";
import { requireUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Welcome" };

/** A starting suggestion from the email's local part, cleaned to the username rules. */
function suggest(email: string) {
  return normalizeUsername(
    email
      .split("@")[0]
      .replace(/[^\p{L}\p{M}\p{N} ._'’&-]/gu, "")
      .slice(0, USERNAME_MAX),
  );
}

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const returnTo = safeReturnTo((await searchParams).returnTo) ?? "/";
  const user = await requireUser(`/onboarding${returnTo !== "/" ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`);
  if (user.onboarded) redirect(returnTo);

  return (
    <main className="flex flex-1 flex-col gap-8 pt-[calc(var(--safe-top)+40px)] pb-[calc(var(--safe-bottom)+32px)]">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="font-display text-display text-ink">Welcome</h1>
        <p className="text-body text-ink-2">
          Pick a username so your group knows who you are. A picture is optional.
        </p>
      </header>
      <OnboardingForm suggestion={user.username ?? suggest(user.email)} avatarUrl={user.avatarUrl} returnTo={returnTo} />
    </main>
  );
}
