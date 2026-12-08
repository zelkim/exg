"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isoToManilaInputs } from "@/components/format";
import { GroupFields, parseGroupFields, type GroupFieldValues } from "@/components/groups/group-fields";
import { GroupIconSheet } from "@/components/groups/group-icon-picker";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import { deleteGroup, updateGroup } from "@/features/groups/actions";
import type { IsoDateTime, Pesos } from "@/features/shared/types";

/** Organizer only: edit icon, name, date and budget, or delete the group (with confirmation). */
export function EditGroupButton({
  group,
}: {
  group: { id: string; name: string; icon: string; eventAt: IsoDateTime | null; budget: Pesos | null };
}) {
  const router = useRouter();
  const initial = (): GroupFieldValues => ({
    icon: group.icon,
    name: group.name,
    ...(group.eventAt ? isoToManilaInputs(group.eventAt) : { date: "", time: "" }),
    budget: group.budget != null ? String(group.budget) : "",
  });
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  // The edit sheet hands over to the icon picker and comes back, as it does for the delete confirmation.
  const [picking, setPicking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function openSheet() {
    setValues(initial());
    setError(null);
    setFieldErrors({});
    setPicking(false);
    setOpen(true);
  }

  async function save() {
    const input = parseGroupFields(values);
    if (!input.name) {
      setFieldErrors({ name: "Give your group a name." });
      return;
    }
    setPending(true);
    const result = await updateGroup({ groupId: group.id, ...input });
    setPending(false);
    if (!result.ok) {
      setError(result.error.fieldErrors ? null : result.error.message);
      setFieldErrors(result.error.fieldErrors ?? {});
      return;
    }
    setOpen(false);
    router.refresh();
  }

  async function remove() {
    setDeleting(true);
    setDeleteError(null);
    const result = await deleteGroup({ groupId: group.id });
    if (!result.ok) {
      setDeleting(false);
      setDeleteError(result.error.message);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <Button variant="plain" onClick={openSheet} className="min-h-11 px-3">
        Edit
      </Button>
      <Sheet
        open={open && !confirmDelete && !picking}
        onClose={() => setOpen(false)}
        title="Edit group"
        action={
          <Button variant="plain" onClick={save} pending={pending} pendingLabel="Saving…" className="px-3">
            Save
          </Button>
        }
      >
        <form
          className="flex flex-col gap-5 pt-2"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          noValidate
        >
          <GroupFields values={values} onChange={setValues} onPickIcon={() => setPicking(true)} errors={fieldErrors} />
          <InlineMessage>{error}</InlineMessage>
          <button type="submit" hidden />
          <div className="mt-4 border-t border-separator pt-5">
            <Button variant="destructive" size="lg" icon="trash" onClick={() => setConfirmDelete(true)}>
              Delete group
            </Button>
          </div>
        </form>
      </Sheet>
      <GroupIconSheet
        open={open && picking}
        onClose={() => setPicking(false)}
        value={values.icon}
        onPick={(icon) => setValues((v) => ({ ...v, icon }))}
      />
      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this group?"
        message={
          <>
            “{group.name}” and its draw are deleted for everyone in it. Wishlists are kept. This can’t be undone.
          </>
        }
        confirmLabel="Delete group"
        pendingLabel="Deleting…"
        onConfirm={remove}
        pending={deleting}
        error={deleteError}
      />
    </>
  );
}
