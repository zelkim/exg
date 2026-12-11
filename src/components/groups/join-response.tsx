"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { joinByLink } from "@/features/invitations/actions";

/** Joins the group a share link belongs to, then opens it. */
export function JoinResponse({ token, groupName }: { token: string; groupName: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setPending(true);
    setError(null);
    const result = await joinByLink({ token });
    if (!result.ok) {
      setPending(false);
      setError(result.error.message);
      return;
    }
    router.push(`/groups/${result.data.groupId}`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <InlineMessage>{error}</InlineMessage>
      <Button size="lg" onClick={join} pending={pending} pendingLabel="Joining…">
        Join {groupName}
      </Button>
    </div>
  );
}
