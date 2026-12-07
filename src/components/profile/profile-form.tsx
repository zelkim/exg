"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AvatarPicker } from "@/components/profile/avatar-picker";
import { UsernameField, type UsernameStatus } from "@/components/profile/username-field";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { signOut } from "@/features/auth/client";
import { updateUsername } from "@/features/profile/actions";
import type { OnboardedUserDTO } from "@/features/auth/contract";

export function ProfileForm({ user }: { user: OnboardedUserDTO }) {
  const router = useRouter();
  const [saved, setSaved] = useState(user.username);
  const [username, setUsername] = useState(user.username);
  const [status, setStatus] = useState<UsernameStatus>("available");
  const [pending, setPending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const changed = username.trim() !== saved;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!changed || status !== "available") return;
    setPending(true);
    setServerError(null);
    setNote(null);
    const result = await updateUsername({ username: username.trim() });
    setPending(false);
    if (!result.ok) {
      setServerError(result.error.fieldErrors?.username ?? result.error.message);
      return;
    }
    setSaved(username.trim());
    setNote(`Saved. You’re @${username.trim()} now.`);
    router.refresh();
  }

  async function onSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    const result = await signOut();
    if (!result.ok) {
      setSigningOut(false);
      setSignOutError(result.error.message);
      return;
    }
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <AvatarPicker username={saved} avatarUrl={user.avatarUrl} onChange={() => router.refresh()} />

      <form onSubmit={save} className="flex flex-col gap-3" noValidate>
        <UsernameField
          value={username}
          onChange={(value) => {
            setUsername(value);
            setServerError(null);
            setNote(null);
          }}
          onStatus={setStatus}
          current={saved}
          serverError={serverError}
        />
        {changed ? (
          <Button type="submit" pending={pending} pendingLabel="Saving…" disabled={status !== "available"}>
            Save username
          </Button>
        ) : null}
        {note ? <InlineMessage tone="note">{note}</InlineMessage> : null}
      </form>

      <section aria-labelledby="account-heading" className="flex flex-col gap-2">
        <h2 id="account-heading" className="px-1 text-footnote font-semibold tracking-wide text-ink-2 uppercase">
          Account
        </h2>
        <div className="flex flex-col rounded-card bg-surface px-4 py-3 shadow-[var(--shadow-card)]">
          <span className="text-footnote text-ink-2">Signed in as</span>
          <span className="text-body break-all text-ink">{user.email}</span>
        </div>
        <Button variant="destructive" size="lg" className="mt-2" onClick={onSignOut} pending={signingOut} pendingLabel="Signing out…">
          Sign out
        </Button>
        <InlineMessage>{signOutError}</InlineMessage>
      </section>
    </div>
  );
}
