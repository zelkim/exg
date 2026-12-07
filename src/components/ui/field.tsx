"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

type FieldProps = {
  label: string;
  /** Shown under the field. Replaced by `error` when there is one. */
  hint?: ReactNode;
  error?: string | null;
  /** Rendered before the input inside the well, e.g. "₱". */
  prefix?: string;
  /** Visually hide the label (it stays the accessible name). */
  hideLabel?: boolean;
  /** Extra content on the right of the label row, e.g. a counter. */
  aside?: ReactNode;
};

const well =
  "flex min-h-12 items-center gap-1 rounded-control bg-surface px-3.5 ring-1 transition-shadow focus-within:ring-2 focus-within:ring-accent";

function FieldFrame({
  id,
  label,
  hint,
  error,
  hideLabel,
  aside,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className={`flex items-baseline justify-between gap-2 ${hideLabel ? "sr-only" : ""}`}>
        <label htmlFor={id} className="text-subhead font-semibold text-ink">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="text-footnote text-danger">
          {error}
        </p>
      ) : hint ? (
        <div id={`${id}-msg`} className="text-footnote text-ink-2">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  prefix,
  hideLabel,
  aside,
  id: idProp,
  className = "",
  ...input
}: FieldProps & ComponentProps<"input">) {
  const autoId = useId();
  const id = idProp ?? autoId;
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} hideLabel={hideLabel} aside={aside}>
      <div className={`${well} ${error ? "ring-danger" : "ring-separator"}`}>
        {prefix ? (
          <span className="text-body text-ink-2" aria-hidden>
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className={`min-w-0 flex-1 bg-transparent py-3 text-body text-ink outline-none focus-visible:outline-none ${className}`}
          {...input}
        />
      </div>
    </FieldFrame>
  );
}

export function TextArea({
  label,
  hint,
  error,
  hideLabel,
  aside,
  id: idProp,
  ...input
}: Omit<FieldProps, "prefix"> & ComponentProps<"textarea">) {
  const autoId = useId();
  const id = idProp ?? autoId;
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} hideLabel={hideLabel} aside={aside}>
      <div className={`${well} py-0 ${error ? "ring-danger" : "ring-separator"}`}>
        <textarea
          id={id}
          rows={3}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className="min-w-0 flex-1 resize-none bg-transparent py-3 text-body text-ink outline-none focus-visible:outline-none"
          {...input}
        />
      </div>
    </FieldFrame>
  );
}
