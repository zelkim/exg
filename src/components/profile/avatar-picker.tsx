"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Avatar } from "@/components/ui/avatar";
import { AVATAR_ACCEPT, AVATAR_FIELD, AVATAR_MAX_BYTES } from "@/features/profile/contract";
import { removeAvatar, uploadAvatar } from "@/features/profile/actions";

/**
 * Display picture with upload and remove. Uploads as soon as a file is picked
 * and shows the local preview meanwhile; errors stay inline under the picture.
 */
export function AvatarPicker({
  username,
  avatarUrl,
  onChange,
}: {
  username: string;
  avatarUrl: string | null;
  onChange?: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(avatarUrl);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    if (file.size > AVATAR_MAX_BYTES) {
      setError("That picture is over 8 MB. Choose a smaller one.");
      return;
    }
    const local = URL.createObjectURL(file);
    setPreview(local);
    setBusy(true);
    setError(null);
    const data = new FormData();
    data.set(AVATAR_FIELD, file);
    const result = await uploadAvatar(data);
    setBusy(false);
    setPreview(null);
    URL.revokeObjectURL(local);
    if (inputRef.current) inputRef.current.value = "";
    if (!result.ok) {
      setError(`Couldn’t upload that picture. ${result.error.message} You can try again or skip it for now.`);
      return;
    }
    setUrl(result.data.avatarUrl);
    onChange?.(result.data.avatarUrl);
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const result = await removeAvatar();
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setUrl(null);
    onChange?.(null);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <Avatar person={{ username: username || "?", avatarUrl: preview ?? url }} size="xl" className={busy ? "opacity-60" : ""} />
        <span className="absolute -right-1 -bottom-1 inline-flex size-9 items-center justify-center rounded-full bg-accent text-on-accent ring-4 ring-bg" aria-hidden>
          <Icon name="camera" className="size-[18px]" />
        </span>
      </div>
      <div className="flex gap-1">
        <label className="pressable inline-flex min-h-11 cursor-pointer items-center rounded-control px-3 text-headline text-accent focus-within:outline-2 focus-within:outline-focus hover:bg-accent-tint/60">
          {busy ? "Uploading…" : url ? "Change picture" : "Add a picture"}
          <input
            ref={inputRef}
            type="file"
            accept={AVATAR_ACCEPT}
            className="sr-only"
            disabled={busy}
            onChange={(event) => pick(event.target.files?.[0])}
          />
        </label>
        {url && !busy ? (
          <button
            type="button"
            onClick={remove}
            className="pressable min-h-11 rounded-control px-3 text-headline text-danger hover:bg-fill"
          >
            Remove
          </button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="max-w-[34ch] text-center text-footnote text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
