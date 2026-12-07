"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { ConfirmSheet } from "@/components/ui/sheet";
import { acceptInvitation, declineInvitation } from "@/features/invitations/actions";

/** Accept or decline a pending invite. Accepting may draw names; the group page then plays the reveal. */
export function InviteResponse({ token, groupName }: { token: string; groupName: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [declined, setDeclined] = useState(false);

  async function accept() {
    setPending("accept");
    setError(null);
    const result = await acceptInvitation({ token });
    if (!result.ok) {
      setPending(null);
      setError(result.error.message);
      return;
    }
    router.push(`/groups/${result.data.groupId}`);
    router.refresh();
  }

  async function decline() {
    setPending("decline");
    setError(null);
    const result = await declineInvitation({ token });
    setPending(null);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setConfirming(false);
    setDeclined(true);
    router.refresh();
  }

  if (declined) {
    return (
      <div role="status" className="flex flex-col items-center gap-2 text-center">
        <p className="text-headline text-ink">You declined this invite</p>
        <p className="text-subhead text-ink-2">The others can go ahead without you. Changed your mind? Ask the organizer to invite you again.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <InlineMessage>{error}</InlineMessage>
      <Button size="lg" onClick={accept} pending={pending === "accept"} pendingLabel="Joining…" disabled={pending !== null}>
        Join {groupName}
      </Button>
      <Button variant="plain" size="lg" onClick={() => setConfirming(true)} disabled={pending !== null}>
        Decline invite
      </Button>
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Decline this invite?"
        message="You won’t be part of the draw, and the organizer will see that you declined. To join later, they’d need to invite you again."
        confirmLabel="Decline invite"
        pendingLabel="Declining…"
        onConfirm={decline}
        pending={pending === "decline"}
      />
    </div>
  );
}
