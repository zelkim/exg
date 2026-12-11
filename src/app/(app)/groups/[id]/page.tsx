import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icon";
import { Illustration } from "@/components/illustration";
import { formatShortDate, people, requestTime } from "@/components/format";
import { DrawNamesButton, ReshuffleButton } from "@/components/groups/draw-controls";
import { DrawnGroup } from "@/components/groups/drawn-group";
import { EditGroupButton } from "@/components/groups/edit-group-sheet";
import { GroupIcon } from "@/components/groups/group-icon";
import { GroupMeta } from "@/components/groups/group-meta";
import { InviteMoreButton } from "@/components/groups/invite-more-sheet";
import { JoinLinkCard } from "@/components/groups/join-link-card";
import { MemberList } from "@/components/groups/member-list";
import { PendingInviteRow } from "@/components/groups/pending-invite-row";
import { LiveNowCard, PresentButton } from "@/components/groups/present-entry";
import { HIDE_RECIPIENT_COOKIE } from "@/components/groups/hide-recipient-cookie";
import { HideableRecipient } from "@/components/groups/hideable-recipient";
import { AutoRefresh } from "@/components/shell/auto-refresh";
import { PageHeader } from "@/components/shell/page-header";
import { ButtonLink } from "@/components/ui/button";
import { ListSection } from "@/components/ui/list";
import { RecipientWishlist } from "@/components/wishlist/recipient-wishlist";
import { WishlistNudge } from "@/components/wishlist/wishlist-nudge";
import { requireOnboardedUser } from "@/features/auth/queries";
import { MIN_MEMBERS, readyToDraw, type DrawnGroupDTO, type GatheringGroupDTO } from "@/features/groups/contract";
import { getGroupView } from "@/features/groups/queries";

export async function generateMetadata({ params }: PageProps<"/groups/[id]">): Promise<Metadata> {
  const { id } = await params;
  const group = await getGroupView(id);
  return { title: group?.name ?? "Group" };
}

export default async function GroupPage({ params }: PageProps<"/groups/[id]">) {
  const { id } = await params;
  const [me, group, cookieStore] = await Promise.all([requireOnboardedUser(`/groups/${id}`), getGroupView(id), cookies()]);
  if (!group) notFound();
  const now = requestTime();
  return group.status === "GATHERING" ? (
    <Gathering group={group} now={now} myEmail={me.email} />
  ) : (
    <Drawn group={group} now={now} recipientHidden={cookieStore.has(HIDE_RECIPIENT_COOKIE)} />
  );
}

function Header({ group, now, eyebrow }: { group: GatheringGroupDTO | DrawnGroupDTO; now: number; eyebrow: string }) {
  return (
    <PageHeader
      title={group.name}
      eyebrow={eyebrow}
      back={{ href: "/", label: "Groups" }}
      leading={<GroupIcon icon={group.icon} sparkles className="size-30" />}
      align="center"
      action={group.isOwner ? <EditGroupButton group={group} /> : null}
    >
      <div className="mt-3">
        <GroupMeta eventAt={group.eventAt} budget={group.budget} now={now} className="justify-center" />
      </div>
    </PageHeader>
  );
}

function Gathering({ group, now, myEmail }: { group: GatheringGroupDTO; now: number; myEmail: string }) {
  const waiting = group.pending.length;
  const needed = Math.max(0, MIN_MEMBERS - group.members.length - waiting);
  const total = group.members.length + waiting;

  const names = group.pending.map((p) => p.person?.username ?? p.email);
  const waitingOn =
    names.length <= 2 ? names.join(" and ") : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
  const ready = readyToDraw(group.members.length, waiting);
  const organizer = group.members.find((m) => m.isOwner)?.username ?? "The organizer";
  const drawnBy = group.isOwner ? "You draw names" : `${organizer} draws names`;

  return (
    <div className="flex flex-col gap-8">
      <AutoRefresh />
      <Header group={group} now={now} eyebrow={group.isOwner ? "You organize this group" : "Gathering"} />

      <section aria-labelledby="status-heading" className="flex flex-col items-center gap-3 text-center">
        <Illustration
          name="waiting"
          preserveAspectRatio="xMidYMid slice"
          className="aspect-[440/200] w-full max-w-[300px] text-ink-3"
        />
        <h2 id="status-heading" className="font-display text-title text-ink" aria-live="polite">
          {ready ? "Everyone’s in!" : waiting > 0 ? `Waiting on ${waitingOn}` : `Invite ${people(needed)} more`}
        </h2>
        <p className="max-w-[36ch] text-body text-ink-2">
          {ready
            ? group.isOwner
              ? `All ${group.members.length} names are in the Santa hat. Draw whenever you’re ready, and everyone finds out at once.`
              : `All ${group.members.length} names are in the Santa hat. Now we wait for ${organizer} to draw. We’ll email you when it happens.`
            : waiting > 0
              ? `${group.members.length} of ${total} are in. ${drawnBy} once everyone has answered.`
              : `A draw needs at least ${MIN_MEMBERS} people. ${drawnBy} once everyone invited has joined.`}
        </p>
        {ready && group.isOwner ? <DrawNamesButton groupId={group.id} /> : null}
      </section>

      {group.myWishlistCount === 0 ? (
        <section className="flex flex-col gap-3 rounded-card bg-accent-tint p-4">
          <div className="flex gap-3">
            <Icon name="gift" className="mt-0.5 size-6 shrink-0 text-accent" />
            <div className="flex flex-col gap-0.5">
              <h2 className="text-headline text-ink">Set up your wishlist</h2>
              <p className="text-subhead text-ink-2">Whoever draws you will see it. It takes a minute and saves them guessing.</p>
            </div>
          </div>
          <ButtonLink href="/wishlist" className="w-full">
            Add to your wishlist
          </ButtonLink>
        </section>
      ) : (
        <ButtonLink href="/wishlist" variant="secondary" icon="tab-wishlist">
          Your wishlist has {group.myWishlistCount} {group.myWishlistCount === 1 ? "item" : "items"}
        </ButtonLink>
      )}

      {waiting > 0 ? (
        <ListSection
          title={`Waiting on · ${waiting}`}
          id="pending-heading"
          footer={group.isOwner ? "Resend an invite if it got lost, or revoke it if they can’t join." : null}
        >
          {group.pending.map((invite) => (
            <PendingInviteRow key={invite.id} invite={invite} canManage={group.isOwner} now={now} />
          ))}
        </ListSection>
      ) : null}

      <MemberList members={group.members} removeFrom={group.isOwner ? group.id : undefined} />

      {group.isOwner ? (
        <>
          <JoinLinkCard groupId={group.id} groupName={group.name} joinLink={group.joinLink} />
          <InviteMoreButton groupId={group.id} groupName={group.name} myEmail={myEmail} joinLink={group.joinLink} />
        </>
      ) : null}
    </div>
  );
}

function Drawn({ group, now, recipientHidden }: { group: DrawnGroupDTO; now: number; recipientHidden: boolean }) {
  const wishlist = (
    <RecipientWishlist
      name={group.recipient.username}
      items={group.recipientWishlist}
      emptyAction={
        <WishlistNudge groupId={group.id} name={group.recipient.username} initialSentAt={group.wishlistNudgedAt} />
      }
    />
  );
  return (
    <DrawnGroup
      // A reshuffle is a new draw: start over, so its reveal plays.
      key={group.drawnAt}
      groupId={group.id}
      groupName={group.name}
      groupIcon={group.icon}
      recipient={group.recipient}
      revealSeen={group.revealSeen}
      wishlist={wishlist}
      header={<Header group={group} now={now} eyebrow={`Names drawn ${formatShortDate(group.drawnAt)}`} />}
    >
      <div className="flex flex-col gap-8">
        {!group.isOwner && group.presentation.live ? (
          <LiveNowCard
            groupId={group.id}
            organizer={group.members.find((m) => m.isOwner)?.username ?? "The organizer"}
          />
        ) : null}
        <HideableRecipient
          recipient={group.recipient}
          initialHidden={recipientHidden}
          wishlist={
            <section aria-labelledby="wishlist-heading" className="flex flex-col gap-2">
              <div className="flex items-end justify-between gap-3 px-1">
                <h2 id="wishlist-heading" className="text-footnote font-semibold tracking-wide text-ink-2 uppercase">
                  {group.recipient.username}’s wishlist
                </h2>
                {group.recipientWishlist.length > 1 ? (
                  <span className="text-footnote text-ink-2">Most wanted first</span>
                ) : null}
              </div>
              {wishlist}
            </section>
          }
        />
        <MemberList members={group.members} title="In this group" showJoined={false} />
        {group.isOwner ? <PresentButton groupId={group.id} presentation={group.presentation} /> : null}
        {group.isOwner ? <ReshuffleButton groupId={group.id} /> : null}
      </div>
    </DrawnGroup>
  );
}
