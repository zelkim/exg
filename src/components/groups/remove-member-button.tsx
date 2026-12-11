"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconButton } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/sheet";
import { removeMember } from "@/features/invitations/actions";

/** Organizer only, before the draw: takes someone out of the group. */
export function RemoveMemberButton({ groupId, memberId, name }: { groupId: string; memberId: string; name: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setPending(true);
    setError(null);
    const result = await removeMember({ groupId, memberId });
    setPending(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  return (
    <>
      <IconButton icon="trash" label={`Remove ${name} from the group`} onClick={() => setConfirming(true)} className="-mr-2" />
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title={`Remove ${name}?`}
        message={`${name} won’t be in the draw. If they have the group link, reset it so they can’t join again.`}
        confirmLabel="Remove from group"
        pendingLabel="Removing…"
        onConfirm={remove}
        pending={pending}
        error={error}
      />
    </>
  );
}
