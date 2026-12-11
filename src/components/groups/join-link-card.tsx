"use client";

import { useState } from "react";
import { useJoinLink } from "@/components/groups/use-join-link";
import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/sheet";

/** The organizer's share link: one link anyone can use to join, with no email per person. */
export function JoinLinkPanel({ groupId, groupName, joinLink }: { groupId: string; groupName: string; joinLink: string | null }) {
  const link = useJoinLink(groupId, groupName, joinLink);
  const [confirming, setConfirming] = useState(false);

  async function reset() {
    await link.reset();
    setConfirming(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-subhead text-ink-2">
        Post one link in your group chat. Anyone with it can join until you draw names, and nobody has to wait for an
        email.
      </p>
      {link.url ? (
        <p className="truncate rounded-control bg-fill px-3 py-2 text-footnote text-ink-2 select-all">{link.url}</p>
      ) : null}
      <div className="flex gap-2">
        <Button icon="link" onClick={link.copy} disabled={link.busy} className="flex-1">
          Copy link
        </Button>
        {link.canShare ? (
          <Button variant="secondary" icon="arrow-up-right" onClick={link.share} disabled={link.busy}>
            Share
          </Button>
        ) : null}
      </div>
      <p className="text-footnote text-ink-2 empty:hidden" role="status" aria-live="polite">
        {link.status}
      </p>
      {link.error && !confirming ? (
        <p role="alert" className="text-footnote text-danger">
          {link.error}
        </p>
      ) : null}
      {link.url ? (
        <Button variant="plain" onClick={() => setConfirming(true)} className="-ml-4 self-start">
          Reset link
        </Button>
      ) : null}
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Reset the link?"
        message="The old link stops working, so nobody new can join with it. People who already joined stay in the group."
        confirmLabel="Reset link"
        pendingLabel="Resetting…"
        onConfirm={reset}
        pending={link.busy}
        error={link.error}
      />
    </div>
  );
}
