import { Icon } from "@/components/icon";
import { RemoveMemberButton } from "@/components/groups/remove-member-button";
import { Avatar } from "@/components/ui/avatar";
import { ListRow, ListSection } from "@/components/ui/list";
import type { GroupMemberDTO } from "@/features/groups/contract";

/**
 * Everyone who has joined. Labels say who organizes and which row is you; nothing hints at the draw.
 * With `removeFrom` (the group id, organizer only, before the draw) each other member gets a remove button.
 */
export function MemberList({
  members,
  title = "Joined",
  showJoined = true,
  removeFrom,
}: {
  members: GroupMemberDTO[];
  title?: string;
  showJoined?: boolean;
  removeFrom?: string;
}) {
  return (
    <ListSection title={`${title} · ${members.length}`} id="members-heading">
      {members.map((member) => (
        <ListRow key={member.id}>
          <Avatar person={member} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body text-ink">
              {member.username}
              {member.isYou ? <span className="text-ink-2"> (you)</span> : null}
            </span>
            {member.isOwner ? <span className="text-footnote text-ink-2">Organizer</span> : null}
          </div>
          {showJoined ? (
            <span className="inline-flex items-center gap-1 text-footnote text-ink-2">
              <Icon name="check" className="size-4 text-accent" />
              Joined
            </span>
          ) : null}
          {removeFrom && !member.isOwner && !member.isYou ? (
            <RemoveMemberButton groupId={removeFrom} memberId={member.id} name={member.username} />
          ) : null}
        </ListRow>
      ))}
    </ListSection>
  );
}
