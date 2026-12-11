import type { Metadata } from "next";
import { Illustration } from "@/components/illustration";
import { InviteOutcome, InviteShell, JoinableGroupHeader } from "@/components/groups/invite-shell";
import { JoinResponse } from "@/components/groups/join-response";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/features/auth/queries";
import type { CurrentUserDTO } from "@/features/auth/contract";
import type { JoinLinkViewDTO } from "@/features/invitations/contract";
import { getJoinLinkView } from "@/features/invitations/queries";

export const metadata: Metadata = { title: "Join a group" };

/** A group's share link: anyone signed in can join while the group is gathering. */
export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const [link, user] = await Promise.all([getJoinLinkView(token), getCurrentUser()]);

  if (!link) {
    return (
      <InviteShell>
        <Illustration name="invite" className="size-32 text-ink-3" />
        <h1 className="font-display text-title text-ink">This link doesn’t work</h1>
        <p className="max-w-[34ch] text-body text-ink-2">
          The organizer may have reset it, or it was copied incompletely. Ask them for the current link.
        </p>
        <ButtonLink href="/" size="lg" variant="secondary" className="mt-2">
          Go to your groups
        </ButtonLink>
      </InviteShell>
    );
  }

  return (
    <InviteShell>
      <JoinableGroupHeader group={link.group} invitedBy={link.invitedBy.username} />
      <div className="w-full pt-4">
        <JoinState link={link} user={user} />
      </div>
    </InviteShell>
  );
}

function JoinState({ link, user }: { link: JoinLinkViewDTO; user: CurrentUserDTO | null }) {
  const { group } = link;
  const returnTo = encodeURIComponent(`/join/${link.token}`);

  if (link.viewerIsMember) {
    return (
      <InviteOutcome title="You’re already in this group" body={`You’re a member of ${group.name}, so there’s nothing to do.`}>
        <ButtonLink href={`/groups/${group.id}`} size="lg">
          Open {group.name}
        </ButtonLink>
      </InviteOutcome>
    );
  }
  if (group.status === "DRAWN") {
    return (
      <InviteOutcome
        title="Names are already drawn"
        body="This group drew names already, so it can’t take anyone new. Maybe next year."
      />
    );
  }
  if (!user) {
    return (
      <div className="flex flex-col gap-3 text-center">
        <ButtonLink href={`/sign-in?returnTo=${returnTo}`} size="lg">
          Sign in to join
        </ButtonLink>
        <p className="text-footnote text-ink-2">New here? Signing in with your email makes your account.</p>
      </div>
    );
  }
  if (!user.onboarded) {
    return (
      <div className="flex flex-col gap-3 text-center">
        <ButtonLink href={`/onboarding?returnTo=${returnTo}`} size="lg">
          Pick a username to join
        </ButtonLink>
        <p className="text-footnote text-ink-2">One quick step, then you’re back here.</p>
      </div>
    );
  }
  return <JoinResponse token={link.token} groupName={group.name} />;
}
