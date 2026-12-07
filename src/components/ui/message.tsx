import type { ReactNode } from "react";

/**
 * Inline feedback. Errors are announced (role="alert"); notes are polite.
 * Errors are always words plus colour, never colour alone.
 */
export function InlineMessage({ tone = "error", children }: { tone?: "error" | "note"; children: ReactNode }) {
  if (!children) return null;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-control px-4 py-3 text-subhead ${
        tone === "error" ? "bg-fill text-danger" : "bg-accent-tint text-ink"
      }`}
    >
      {children}
    </div>
  );
}
