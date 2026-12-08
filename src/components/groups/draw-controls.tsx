"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { ConfirmSheet } from "@/components/ui/sheet";
import { drawNames, reshuffleNames } from "@/features/draw/actions";

/** The organizer's Draw names button, once everyone is in. The page turns into the reveal on success. */
export function DrawNamesButton({ groupId }: { groupId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function draw() {
    setPending(true);
    setError(null);
    const result = await drawNames({ groupId });
    if (!result.ok) {
      setPending(false);
      setError(result.error.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Button size="lg" variant="gift" icon="gift" onClick={draw} pending={pending} pendingLabel="Drawing names…">
        Draw names
      </Button>
      <InlineMessage>{error}</InlineMessage>
    </div>
  );
}

/** The organizer's way to draw again after the draw, behind a confirmation. */
export function ReshuffleButton({ groupId }: { groupId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reshuffle() {
    setPending(true);
    setError(null);
    const result = await reshuffleNames({ groupId });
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
      <div className="flex flex-col items-center gap-1 text-center">
        <Button variant="plain" icon="refresh" onClick={() => setConfirming(true)}>
          Reshuffle names
        </Button>
        <p className="max-w-[34ch] text-footnote text-ink-2">Only you can do this, as the organizer.</p>
      </div>
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Reshuffle names?"
        message={
          <>
            Back into the Santa hat they go. Everyone, you included, gets someone new and sees the reveal again, and
            everyone is emailed. Anyone who already bought a gift will have to start over.
          </>
        }
        confirmLabel="Reshuffle names"
        pendingLabel="Reshuffling…"
        onConfirm={reshuffle}
        pending={pending}
        error={error}
      />
    </>
  );
}
