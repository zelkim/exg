"use client";

import { useState, useSyncExternalStore } from "react";
import { getJoinLink, resetJoinLink } from "@/features/invitations/actions";

const noSubscription = () => () => {};
const browserCanShare = () => typeof navigator.share === "function";

/**
 * The organizer's share link for a group: copy, share and reset. The link is
 * created on the server the first time it is asked for.
 */
export function useJoinLink(groupId: string, groupName: string, initialUrl: string | null) {
  const [url, setUrl] = useState(initialUrl);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canShare = useSyncExternalStore(noSubscription, browserCanShare, () => false);

  async function fetchUrl(): Promise<string> {
    if (url) return url;
    const result = await getJoinLink({ groupId });
    if (!result.ok) throw new Error(result.error.message);
    setUrl(result.data.url);
    return result.data.url;
  }

  async function run(task: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      setStatus(await task());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const copy = () =>
    run(async () => {
      try {
        if (url) await navigator.clipboard.writeText(url);
        else if (typeof ClipboardItem === "function") {
          // Safari only allows a clipboard write during the click, so hand it the pending link.
          const text = fetchUrl().then((link) => new Blob([link], { type: "text/plain" }));
          await navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]);
        } else await navigator.clipboard.writeText(await fetchUrl());
      } catch (caught) {
        // A server refusal keeps its message; a blocked clipboard falls back to the link on screen.
        if (!(caught instanceof DOMException)) throw caught;
        await fetchUrl();
        throw new Error("Couldn’t copy automatically. Select the link above and copy it.");
      }
      return "Link copied. Paste it in your group chat.";
    });

  const share = () =>
    run(async () => {
      const link = await fetchUrl();
      try {
        await navigator.share({ title: `Join ${groupName}`, text: `Join ${groupName} on Monitoa`, url: link });
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return null;
        throw caught;
      }
      return null;
    });

  const reset = () =>
    run(async () => {
      const result = await resetJoinLink({ groupId });
      if (!result.ok) throw new Error(result.error.message);
      setUrl(result.data.url);
      return "New link made. The old one no longer works.";
    });

  return { url, status, error, busy, canShare, copy, share, reset };
}
