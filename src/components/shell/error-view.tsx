"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

/** Shared body for error boundaries: says something failed, offers a retry and a way home. */
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <h1 className="font-display text-title text-ink">Something went wrong</h1>
      <p className="max-w-[34ch] text-body text-ink-2">
        This page didn’t load. Check your connection and try again. Your groups and wishlist are safe.
      </p>
      <div className="mt-2 flex w-full flex-col gap-2">
        <Button size="lg" onClick={retry}>
          Try again
        </Button>
        <ButtonLink href="/" size="lg" variant="plain">
          Go to your groups
        </ButtonLink>
      </div>
    </div>
  );
}
