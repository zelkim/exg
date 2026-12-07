"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmailChips } from "@/components/groups/email-chips";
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

export function InviteMoreButton({ groupId, myEmail }: { groupId: string; myEmail: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InviteResultDTO | null>(null);

  function close() {
    setOpen(false);
    setEmails([]);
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
          />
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
