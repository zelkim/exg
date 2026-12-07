"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AvatarPicker } from "@/components/profile/avatar-picker";
import { UsernameField, type UsernameStatus } from "@/components/profile/username-field";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { completeOnboarding } from "@/features/profile/actions";

export function OnboardingForm({
  suggestion,
  avatarUrl,
  returnTo,
}: {
  suggestion: string;
  avatarUrl: string | null;
  returnTo: string;
}) {
  const router = useRouter();
  const [username, setUsername] = useState(suggestion);
  const [status, setStatus] = useState<UsernameStatus>("idle");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (status !== "available") {
      setFieldError(status === "idle" ? "Choose a username." : null);
      return;
    }
    setPending(true);
    setError(null);
    const result = await completeOnboarding({ username: username.trim() });
    if (!result.ok) {
      setPending(false);
      setFieldError(result.error.fieldErrors?.username ?? null);
      setError(result.error.fieldErrors?.username ? null : result.error.message);
      return;
    }
    router.replace(returnTo);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8" noValidate>
      <AvatarPicker username={username} avatarUrl={avatarUrl} />
      <UsernameField
        value={username}
        onChange={(value) => {
          setUsername(value);
          setFieldError(null);
        }}
        onStatus={setStatus}
        serverError={fieldError}
      />
      <InlineMessage>{error}</InlineMessage>
      <Button type="submit" size="lg" pending={pending} pendingLabel="Setting up…" disabled={status === "checking"}>
        Continue
      </Button>
    </form>
  );
}
