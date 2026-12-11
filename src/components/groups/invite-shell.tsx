import { formatEventDate, formatPesos, people } from "@/components/format";
import { GroupIcon } from "@/components/groups/group-icon";
import { AvatarStack } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import type { JoinableGroupDTO } from "@/features/invitations/contract";

/** Full-height centred column for the invite and join-link pages. */
export function InviteShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 pt-[calc(var(--safe-top)+40px)] pb-[calc(var(--safe-bottom)+40px)] text-center">
      {children}
    </main>
  );
}

/** "{name} invited you to", the group, who's in and the facts. */
export function JoinableGroupHeader({ group, invitedBy }: { group: JoinableGroupDTO; invitedBy: string }) {
  const facts = [
    people(group.memberCount),
    group.eventAt ? formatEventDate(group.eventAt) : null,
    group.budget != null ? `${formatPesos(group.budget)} budget` : null,
  ].filter(Boolean);
  return (
    <>
      <GroupIcon icon={group.icon} className="size-32" />
      <div className="flex flex-col items-center gap-2">
        <p className="text-subhead text-ink-2">{invitedBy} invited you to</p>
        <h1 className="font-display text-display break-words text-ink">{group.name}</h1>
        <AvatarStack people={group.memberPreview} />
        <p className="text-subhead text-ink-2">{facts.join(" · ")}</p>
      </div>
    </>
  );
}

/** A final state with an explanation and a way out. */
export function InviteOutcome({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <h2 className="text-headline text-ink">{title}</h2>
      <p className="max-w-[34ch] text-subhead text-ink-2">{body}</p>
      <div className="mt-3 flex w-full flex-col gap-2">
        {children}
        <ButtonLink href="/" size="lg" variant={children ? "plain" : "secondary"}>
          Go to your groups
        </ButtonLink>
      </div>
    </div>
  );
}
