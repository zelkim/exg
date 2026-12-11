import type { Metadata } from "next";
import { Illustration } from "@/components/illustration";
import { InviteOutcome as Outcome, InviteShell as Shell, JoinableGroupHeader } from "@/components/groups/invite-shell";
import { InviteResponse } from "@/components/groups/invite-response";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/features/auth/queries";
import type { CurrentUserDTO } from "@/features/auth/contract";
import type { InvitationViewDTO } from "@/features/invitations/contract";
import { getInvitationByToken } from "@/features/invitations/queries";

export const metadata: Metadata = { title: "Invitation" };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const [invite, user] = await Promise.all([getInvitationByToken(token), getCurrentUser()]);

  if (!invite) {
    return (
      <Shell>
        <Illustration name="invite" className="size-32 text-ink-3" />
        <h1 className="font-display text-title text-ink">This invite link doesn’t work</h1>
        <p className="max-w-[34ch] text-body text-ink-2">
          It may have been copied incompletely, or the group was deleted. Ask the organizer to send it again.
        </p>
        <ButtonLink href="/" size="lg" variant="secondary" className="mt-2">
          Go to your groups
        </ButtonLink>
      </Shell>
    );
  }

  return (
    <Shell>
      <JoinableGroupHeader group={invite.group} invitedBy={invite.invitedBy.username} />
      <div className="w-full pt-4">
        <InviteState invite={invite} user={user} />
      </div>
    </Shell>
  );
}

function InviteState({ invite, user }: { invite: InvitationViewDTO; user: CurrentUserDTO | null }) {
  const { group } = invite;
  const groupLink = (
    <ButtonLink href={`/groups/${group.id}`} size="lg">
      Open {group.name}
    </ButtonLink>
  );

  if (invite.viewerIsMember) {
    return (
      <Outcome title="You’re already in this group" body={`You’re a member of ${group.name}, so there’s nothing to accept.`}>
        {groupLink}
      </Outcome>
    );
  }
  if (invite.status === "ACCEPTED") {
    return (
      <Outcome
        title="This invite has been used"
        body={`Someone already joined with it. If that wasn’t you, ask ${invite.invitedBy.username} for a new invite.`}
      />
    );
  }
  if (invite.status === "DECLINED") {
    return (
      <Outcome
        title="This invite was declined"
        body={`If that was a mistake, ask ${invite.invitedBy.username} to invite you again.`}
      />
    );
  }
  if (invite.status === "REVOKED") {
    return (
      <Outcome
        title="This invite was withdrawn"
        body={`The organizer cancelled it. If you think that’s a mistake, ask ${invite.invitedBy.username}.`}
      />
    );
  }
  if (group.status === "DRAWN") {
    return (
      <Outcome
        title="Names are already drawn"
        body="This group drew names without you, so it can’t take anyone new. Maybe next year."
      />
    );
  }
  if (!user) {
    const returnTo = encodeURIComponent(`/invite/${invite.token}`);
    return (
      <div className="flex flex-col gap-3 text-center">
        <ButtonLink href={`/sign-in?returnTo=${returnTo}`} size="lg">
          Sign in to join
        </ButtonLink>
        <p className="text-footnote text-ink-2">
          Sent to <span className="break-all">{invite.email}</span>. You can join with any email you sign in with.
        </p>
      </div>
    );
  }
  if (!user.onboarded) {
    const returnTo = encodeURIComponent(`/invite/${invite.token}`);
    return (
      <div className="flex flex-col gap-3 text-center">
        <ButtonLink href={`/onboarding?returnTo=${returnTo}`} size="lg">
          Pick a username to join
        </ButtonLink>
        <p className="text-footnote text-ink-2">One quick step, then you’re back here.</p>
      </div>
    );
  }
  return <InviteResponse token={invite.token} groupName={group.name} />;
}
