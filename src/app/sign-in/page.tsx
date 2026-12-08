import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FeatureList } from "@/components/auth/feature-list";
import { SignInForm } from "@/components/auth/sign-in-form";
import { safeReturnTo } from "@/components/format";
import { Illustration } from "@/components/illustration";
import { InlineMessage } from "@/components/ui/message";
import { getAuthOptions, getCurrentUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Sign in" };

/** Better Auth sends expired or reused magic links back here with ?error=<CODE>. */
const linkErrors: Record<string, string> = {
  EXPIRED_TOKEN: "That sign-in link has expired. Links last 15 minutes, so enter your email for a fresh one.",
  INVALID_TOKEN: "That sign-in link was already used or isn’t valid. Enter your email for a new one.",
  default: "That sign-in link didn’t work. Enter your email and we’ll send a new one.",
};

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const query = await searchParams;
  const returnTo = safeReturnTo(query.returnTo) ?? "/";
  const linkError = query.error ? linkErrors[String(query.error)] ?? linkErrors.default : null;
  const [user, options] = await Promise.all([getCurrentUser(), getAuthOptions()]);
  if (user) redirect(user.onboarded ? returnTo : `/onboarding?returnTo=${encodeURIComponent(returnTo)}`);

  const joining = returnTo.startsWith("/invite/");

  return (
    <main className="flex flex-1 flex-col pb-[calc(var(--safe-bottom)+32px)]">
      {/* The sign-in itself fills the first screen, unchanged; the feature notes wait below it. */}
      <div className="flex min-h-svh flex-col justify-center gap-8 pt-[calc(var(--safe-top)+32px)] pb-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Illustration name="sign-in-hero" className="aspect-[4/3] w-60 text-ink-3" />
          <h1 className="font-display text-display text-ink">{joining ? "Sign in to join" : "Monitoa"}</h1>
          <p className="max-w-[32ch] text-body text-ink-2">
            {joining
              ? "Sign in to accept your invite. You’ll set up a username next if you’re new."
              : "Join your group, fill in your wishlist, and find out who you’re giving to."}
          </p>
        </div>
        {linkError ? <InlineMessage>{linkError}</InlineMessage> : null}
        <SignInForm
          returnTo={returnTo}
          googleEnabled={options.googleEnabled}
          emailsPrintedToConsole={options.emailsPrintedToConsole}
        />
      </div>
      <FeatureList />
    </main>
  );
}
