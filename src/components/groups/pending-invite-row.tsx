"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { relativeTime } from "@/components/format";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list";
import { ConfirmSheet } from "@/components/ui/sheet";
import type { PendingInviteDTO } from "@/features/groups/contract";
import { resendInvitation, revokeInvitation } from "@/features/invitations/actions";

/** Someone we are still waiting on. Organizers can resend the email or revoke the invite. */
export function PendingInviteRow({
  invite,
  canManage,
  now,
}: {
  invite: PendingInviteDTO;
  canManage: boolean;
  now: number;
}) {
  const router = useRouter();
  const name = invite.person?.username ?? invite.email;
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  async function resend() {
    setResending(true);
    setError(null);
    const result = await resendInvitation({ invitationId: invite.id });
    setResending(false);
    if (result.ok) setStatus(`Invite sent again to ${invite.email}`);
    else setError(result.error.message);
  }

  async function revoke() {
    setRevoking(true);
    setRevokeError(null);
    const result = await revokeInvitation({ invitationId: invite.id });
    setRevoking(false);
    if (!result.ok) {
      setRevokeError(result.error.message);
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  return (
    <ListRow className="flex-wrap">
      {invite.person ? (
        <Avatar person={invite.person} />
      ) : (
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-fill text-ink-2">
          <Icon name="mail" className="size-5" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body text-ink">{name}</span>
        <span className="inline-flex items-center gap-1 text-footnote text-ink-2" aria-live="polite">
          <Icon name="clock" className="size-3.5 shrink-0" />
          {status ?? `Invited ${relativeTime(invite.lastSentAt, now)}`}
        </span>
      </div>
      {canManage ? (
        <div className="-mr-2 flex">
          <IconButton
            icon="refresh"
            label={`Resend invite to ${name}`}
            tone="accent"
            onClick={resend}
            disabled={resending}
          />
          <IconButton icon="trash" label={`Revoke invite for ${name}`} onClick={() => setConfirming(true)} />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="basis-full pl-14 text-footnote text-danger">
          {error}
        </p>
      ) : null}
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Revoke invite?"
        message={
          <>
            {invite.email} won’t be able to join with this invite. If everyone else is in, you can draw names right after.
          </>
        }
        confirmLabel="Revoke invite"
        pendingLabel="Revoking…"
        onConfirm={revoke}
        pending={revoking}
        error={revokeError}
      />
    </ListRow>
  );
}
