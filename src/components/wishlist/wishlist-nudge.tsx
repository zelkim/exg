"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { nudgeRecipientWishlist } from "@/features/notifications/actions";
import type { IsoDateTime } from "@/features/shared/types";

/**
 * For a giver whose recipient has an empty wishlist: email them, without
 * saying who asked, to add some ideas. Once a day; after sending it says so.
 */
export function WishlistNudge({
  groupId,
  name,
  initialSentAt,
}: {
  groupId: string;
  name: string;
  initialSentAt: IsoDateTime | null;
}) {
  const [sent, setSent] = useState(initialSentAt !== null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(event: React.MouseEvent) {
    // Inside the reveal, a tap anywhere skips the animation; keep this one to ourselves.
    event.stopPropagation();
    setPending(true);
    setError(null);
    const result = await nudgeRecipientWishlist({ groupId });
    setPending(false);
    if (result.ok || result.error.code === "RATE_LIMITED") setSent(true);
    else setError(result.error.message);
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-1" role="status">
        <p className="inline-flex items-center gap-1.5 text-headline text-accent">
          <Icon name="check" className="size-[1.1em]" />
          Reminder sent
        </p>
        <p className="max-w-[34ch] text-footnote text-ink-2">
          We asked {name} to add some ideas without saying who it’s from. You can send another tomorrow.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Button variant="secondary" icon="mail" onClick={send} pending={pending} pendingLabel="Sending…">
        Remind them by email
      </Button>
      <p className="max-w-[34ch] text-footnote text-ink-2">They won’t know it was you.</p>
      <InlineMessage>{error}</InlineMessage>
    </div>
  );
}
