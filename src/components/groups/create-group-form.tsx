"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { EmailChips } from "@/components/groups/email-chips";
import { GroupFields, parseGroupFields, type GroupFieldValues } from "@/components/groups/group-fields";
import { GroupIconSheet } from "@/components/groups/group-icon-picker";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { createGroup } from "@/features/groups/actions";
import { MAX_INVITES_PER_REQUEST, MIN_MEMBERS } from "@/features/groups/contract";
import { DEFAULT_GROUP_ICON } from "@/illustrations/groups/manifest";

export function CreateGroupForm({ myEmail }: { myEmail: string }) {
  const router = useRouter();
  const [values, setValues] = useState<GroupFieldValues>({
    icon: DEFAULT_GROUP_ICON,
    name: "",
    date: "",
    time: "",
    budget: "",
  });
  const [picking, setPicking] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const [limitHit, setLimitHit] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Move focus to the first field that needs fixing.
  useEffect(() => {
    if (Object.keys(fieldErrors).length) formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [fieldErrors]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const input = parseGroupFields(values);
    const problems: Record<string, string> = {};
    if (!input.name) problems.name = "Give your group a name.";
    if (draft.trim()) problems.inviteEmails = `Fix or remove “${draft.trim()}” before creating the group.`;
    if (Object.keys(problems).length) {
      setFieldErrors(problems);
      return;
    }
    setPending(true);
    setError(null);
    setFieldErrors({});
    const result = await createGroup({ ...input, inviteEmails: emails });
    if (!result.ok) {
      setPending(false);
      setError(result.error.fieldErrors ? null : result.error.message);
      setFieldErrors(result.error.fieldErrors ?? {});
      return;
    }
    router.push(`/groups/${result.data.groupId}`);
    router.refresh();
  }

  const short = Math.max(0, MIN_MEMBERS - 1 - emails.length);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <GroupFields values={values} onChange={setValues} onPickIcon={() => setPicking(true)} errors={fieldErrors} />
      <GroupIconSheet
        open={picking}
        onClose={() => setPicking(false)}
        value={values.icon}
        onPick={(icon) => setValues((v) => ({ ...v, icon }))}
      />

      <EmailChips
        label="Invite people"
        emails={emails}
        onChange={setEmails}
        max={MAX_INVITES_PER_REQUEST}
        exclude={[myEmail.toLowerCase()]}
        error={fieldErrors.inviteEmails}
        onDraftChange={setDraft}
        onLimit={() => setLimitHit(true)}
        hint="Type or paste email addresses. You can invite more later, or share a link."
      />
      {limitHit || emails.length >= MAX_INVITES_PER_REQUEST ? (
        <InlineMessage tone="note">
          <span className="font-semibold">Inviting a crowd?</span> Create the group with a few people, then share its
          link from the group page. Anyone with the link can join, no email needed.
        </InlineMessage>
      ) : null}

      <div className="flex gap-3 rounded-card bg-accent-tint p-4 text-subhead text-ink">
        <Icon name="gift" className="mt-0.5 size-5 shrink-0 text-accent" />
        <p>
          Once everyone you invited has answered, we’ll email you to draw names. A draw needs at least {MIN_MEMBERS}{" "}
          people, including you
          {short > 0 ? `, so invite ${short === 1 ? "1 more person" : `${short} more people`}` : ""}.
        </p>
      </div>

      <InlineMessage>{error}</InlineMessage>

      <Button type="submit" size="lg" pending={pending} pendingLabel="Creating group…">
        {emails.length ? `Create group and invite ${emails.length}` : "Create group"}
      </Button>
    </form>
  );
}
