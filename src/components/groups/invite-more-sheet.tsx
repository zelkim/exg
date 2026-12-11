"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmailChips } from "@/components/groups/email-chips";
import { useJoinLink } from "@/components/groups/use-join-link";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { Sheet } from "@/components/ui/sheet";
import { MAX_INVITES_PER_REQUEST } from "@/features/groups/contract";
import { inviteToGroup } from "@/features/invitations/actions";
import type { InviteResultDTO } from "@/features/invitations/contract";

const reasons: Record<InviteResultDTO["skipped"][number]["reason"], string> = {
  ALREADY_MEMBER: "is already in the group",
  ALREADY_INVITED: "was already invited",
  INVALID: "isn’t a valid address",
  SELF: "is your own address",
};

export function InviteMoreButton({
  groupId,
  groupName,
  myEmail,
  joinLink,
}: {
  groupId: string;
  groupName: string;
  myEmail: string;
  joinLink: string | null;
}) {
  const router = useRouter();
  const link = useJoinLink(groupId, groupName, joinLink);
  const [limitHit, setLimitHit] = useState(false);
  const [open, setOpen] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InviteResultDTO | null>(null);

  function close() {
    setOpen(false);
    setEmails([]);
    setLimitHit(false);
    setError(null);
    setResult(null);
  }

  async function send() {
    if (emails.length === 0) {
      setError("Add at least one email address.");
      return;
    }
    setPending(true);
    setError(null);
    const response = await inviteToGroup({ groupId, emails });
    setPending(false);
    if (!response.ok) {
      setError(response.error.message);
      return;
    }
    router.refresh();
    if (response.data.skipped.length === 0) close();
    else {
      setResult(response.data);
      setEmails([]);
    }
  }

  return (
    <>
      <Button variant="secondary" icon="person-plus" onClick={() => setOpen(true)} className="w-full">
        Invite more people
      </Button>
      <Sheet
        open={open}
        onClose={close}
        title="Invite people"
        footer={
          <Button size="lg" onClick={send} pending={pending} pendingLabel="Sending…" disabled={emails.length === 0}>
            {emails.length > 1 ? `Send ${emails.length} invites` : "Send invite"}
          </Button>
        }
      >
        <div className="flex flex-col gap-4 pt-2">
          <EmailChips
            label="Email addresses"
            emails={emails}
            onChange={setEmails}
            max={MAX_INVITES_PER_REQUEST}
            exclude={[myEmail.toLowerCase()]}
            hint="Each person gets an email with a link to join."
            onLimit={() => setLimitHit(true)}
          />
          {limitHit || emails.length >= MAX_INVITES_PER_REQUEST ? (
            <div role="status" className="flex flex-col gap-3 rounded-control bg-accent-tint px-4 py-3">
              <p className="text-subhead text-ink">
                <span className="font-semibold">Inviting a crowd?</span> Share one link instead. Anyone with it can
                join, and nobody has to wait for an email.
              </p>
              <Button variant="secondary" icon="link" onClick={link.copy} disabled={link.busy} className="bg-surface">
                Copy group link
              </Button>
              {link.status || link.error ? (
                <p className={`text-footnote ${link.error ? "text-danger" : "text-ink-2"}`}>{link.error ?? link.status}</p>
              ) : null}
              {link.error && link.url ? <p className="truncate text-footnote text-ink-2 select-all">{link.url}</p> : null}
            </div>
          ) : null}
          {result ? (
            <InlineMessage tone="note">
              {result.invited.length > 0 ? `Sent ${result.invited.length}. ` : ""}
              Not sent:{" "}
              {result.skipped.map((s) => `${s.email} ${reasons[s.reason]}`).join("; ")}.
            </InlineMessage>
          ) : null}
          <InlineMessage>{error}</InlineMessage>
        </div>
      </Sheet>
    </>
  );
}
