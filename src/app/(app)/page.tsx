import type { Metadata } from "next";
import { requestTime } from "@/components/format";
import { Illustration } from "@/components/illustration";
import { GroupCard } from "@/components/groups/group-card";
import { InvitationCard } from "@/components/groups/invitation-card";
import { PageHeader } from "@/components/shell/page-header";
import { ButtonLink, IconLink } from "@/components/ui/button";
import { getHome } from "@/features/groups/queries";

export const metadata: Metadata = { title: "Groups" };

export default async function HomePage() {
  const { groups, invitations } = await getHome();
  const now = requestTime();
  const empty = groups.length === 0;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Groups"
        action={empty ? null : <IconLink href="/groups/new" icon="plus" label="Create a group" />}
      />

      {invitations.length > 0 ? (
        <section aria-labelledby="invites-heading" className="flex flex-col gap-2">
          <h2 id="invites-heading" className="px-1 text-footnote font-semibold tracking-wide text-ink-2 uppercase">
            Waiting for your answer
          </h2>
          <ul className="flex flex-col gap-3">
            {invitations.map((invitation) => (
              <InvitationCard key={invitation.token} invitation={invitation} />
            ))}
          </ul>
        </section>
      ) : null}

      {empty ? (
        <section className="flex flex-col items-center gap-4 px-4 pt-6 text-center">
          <Illustration name="empty-groups" className="size-40 text-ink-3" />
          <h2 className="font-display text-title text-ink">Start your first exchange</h2>
          <p className="max-w-[32ch] text-body text-ink-2">
            Make a group, invite people by email, and names are drawn the moment everyone is in.
          </p>
          <ButtonLink href="/groups/new" size="lg" icon="plus" className="mt-2">
            Create a group
          </ButtonLink>
        </section>
      ) : (
        <section aria-labelledby="groups-heading" className="flex flex-col gap-2">
          <h2 id="groups-heading" className="px-1 text-footnote font-semibold tracking-wide text-ink-2 uppercase">
            Your groups
          </h2>
          <ul className="flex flex-col gap-3">
            {groups.map((group) => (
              <GroupCard key={group.id} group={group} now={now} />
            ))}
          </ul>
          <ButtonLink href="/groups/new" variant="secondary" icon="plus" className="mt-3">
            Create a group
          </ButtonLink>
        </section>
      )}
    </div>
  );
}
