"use client";

import { manilaToIso } from "@/components/format";
import { GroupIconButton } from "@/components/groups/group-icon-picker";
import { TextField } from "@/components/ui/field";
import { GROUP_NAME_MAX } from "@/features/groups/contract";

export type GroupFieldValues = { icon: string; name: string; date: string; time: string; budget: string };

/**
 * Icon, name, optional date and time (Manila), optional budget in whole pesos.
 * Shared by create and edit. The icon picker is a sheet the parent shows when
 * `onPickIcon` is called, so the edit sheet can hand over to it.
 */
export function GroupFields({
  values,
  onChange,
  onPickIcon,
  errors = {},
}: {
  values: GroupFieldValues;
  onChange: (values: GroupFieldValues) => void;
  onPickIcon: () => void;
  errors?: Record<string, string | undefined>;
}) {
  const set = (key: keyof GroupFieldValues) => (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...values, [key]: event.target.value });

  return (
    <>
      <div className="flex flex-col items-center gap-1">
        <GroupIconButton value={values.icon} onOpen={onPickIcon} />
        {errors.icon ? <p className="text-footnote text-danger">{errors.icon}</p> : null}
      </div>
      <TextField
        label="Group name"
        name="name"
        required
        maxLength={GROUP_NAME_MAX}
        autoComplete="off"
        placeholder="e.g. Barkada Christmas"
        value={values.name}
        onChange={set("name")}
        error={errors.name}
      />
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-subhead font-semibold text-ink">
          Opening day <span className="font-normal text-ink-2">(optional)</span>
        </legend>
        <div className="grid grid-cols-[3fr_2fr] gap-2">
          <TextField label="Date" hideLabel type="date" name="date" value={values.date} onChange={set("date")} />
          <TextField
            label="Time"
            hideLabel
            type="time"
            name="time"
            value={values.time}
            onChange={set("time")}
            disabled={!values.date}
          />
        </div>
        <p className="text-footnote text-ink-2">
          {errors.eventAt ?? "Used for the countdown and a reminder email three days before."}
        </p>
      </fieldset>
      <TextField
        label="Budget per gift (optional)"
        name="budget"
        prefix="₱"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        placeholder="1,000"
        value={values.budget}
        onChange={(event) => onChange({ ...values, budget: event.target.value.replace(/[^\d]/g, "") })}
        error={errors.budget}
      />
    </>
  );
}

/** Turns the field strings into the contract's shape. */
export function parseGroupFields(values: GroupFieldValues) {
  return {
    icon: values.icon,
    name: values.name.trim(),
    eventAt: values.date ? manilaToIso(values.date, values.time) : null,
    budget: values.budget ? Number(values.budget) : null,
  };
}
