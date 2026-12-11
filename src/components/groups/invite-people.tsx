"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmailChips } from "@/components/groups/email-chips";
import { JoinLinkPanel } from "@/components/groups/join-link-card";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { Segmented } from "@/components/ui/segmented";
import { MAX_INVITES_PER_REQUEST } from "@/features/groups/contract";
import { inviteToGroup } from "@/features/invitations/actions";
import type { InviteResultDTO } from "@/features/invitations/contract";

export type InviteMethod = "link" | "email";

export const inviteMethodOptions = [
  { value: "link", label: "Share a link", icon: "link" },
  { value: "email", label: `Email up to ${MAX_INVITES_PER_REQUEST}`, icon: "mail" },
] as const satisfies { value: InviteMethod; label: string; icon: string }[];

/** Shown when the email list is full: big groups belong on the link. */
export function EmailLimitNote({ onUseLink }: { onUseLink: () => void }) {
  return (
    <div role="status" className="flex flex-col gap-3 rounded-control bg-accent-tint px-4 py-3">
      <p className="text-subhead text-ink">
        <span className="font-semibold">Inviting more than {MAX_INVITES_PER_REQUEST}?</span> Share a link instead.
        Anyone with it can join, and nobody has to wait for an email.
      </p>
      <Button variant="secondary" icon="link" onClick={onUseLink} className="bg-surface">
        Share a link instead
      </Button>
    </div>
  );
}

const reasons: Record<InviteResultDTO["skipped"][number]["reason"], string> = {
  ALREADY_MEMBER: "is already in the group",
  ALREADY_INVITED: "was already invited",
  INVALID: "isn’t a valid address",
  SELF: "is your own address",
};

/** Organizer only, before the draw: invite with the group's share link, or by email (a few at a time). */
export function InvitePeople({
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
  const [method, setMethod] = useState<InviteMethod>("link");
  return (
    <section aria-labelledby="invite-heading" className="flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-separator">
      <h2 id="invite-heading" className="text-headline text-ink">
        Invite people
      </h2>
      <Segmented label="How to invite" options={inviteMethodOptions} value={method} onChange={setMethod} />
      {method === "link" ? (
        <JoinLinkPanel groupId={groupId} groupName={groupName} joinLink={joinLink} />
      ) : (
        <EmailInvitePanel groupId={groupId} myEmail={myEmail} onUseLink={() => setMethod("link")} />
      )}
    </section>
  );
}

function EmailInvitePanel({ groupId, myEmail, onUseLink }: { groupId: string; myEmail: string; onUseLink: () => void }) {
  const router = useRouter();
  const [emails, setEmails] = useState<string[]>([]);
  const [limitHit, setLimitHit] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InviteResultDTO | null>(null);

  async function send() {
    setPending(true);
    setError(null);
    setResult(null);
    const response = await inviteToGroup({ groupId, emails });
    setPending(false);
    if (!response.ok) {
      setError(response.error.message);
      return;
    }
    setResult(response.data);
    setEmails([]);
    setLimitHit(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <EmailChips
        label="Email addresses"
        emails={emails}
        onChange={(next) => {
          setEmails(next);
          setResult(null);
        }}
        max={MAX_INVITES_PER_REQUEST}
        exclude={[myEmail.toLowerCase()]}
        hint="Each person gets an email with a link to join."
        onLimit={() => setLimitHit(true)}
      />
      {limitHit || emails.length >= MAX_INVITES_PER_REQUEST ? <EmailLimitNote onUseLink={onUseLink} /> : null}
      {result ? (
        <InlineMessage tone="note">
          {result.invited.length > 0 ? `Sent ${result.invited.length === 1 ? "1 invite" : `${result.invited.length} invites`}.` : ""}
          {result.skipped.length > 0
            ? ` Not sent: ${result.skipped.map((s) => `${s.email} ${reasons[s.reason]}`).join("; ")}.`
            : ""}
        </InlineMessage>
      ) : null}
      <InlineMessage>{error}</InlineMessage>
      <Button icon="mail" onClick={send} pending={pending} pendingLabel="Sending…" disabled={emails.length === 0}>
        {emails.length > 1 ? `Send ${emails.length} invites` : "Send invite"}
      </Button>
    </div>
  );
}
