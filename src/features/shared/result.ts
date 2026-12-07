/**
 * Every server action returns an ActionResult. Actions never throw for
 * expected failures (validation, permissions, conflicts); they return
 * `{ ok: false, error }` so the UI can show the message inline.
 */
export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "CONFLICT"
  /** The group has already drawn names; membership and invites are frozen. */
  | "GROUP_LOCKED"
  | "RATE_LIMITED"
  /** A third-party service (Serper, Resend, storage) failed. */
  | "UPSTREAM"
  | "UNKNOWN";

export type ActionError = {
  code: ErrorCode;
  /** Human-readable, safe to show to the user as-is. */
  message: string;
  /** Per-field messages for form validation, keyed by input field name. */
  fieldErrors?: Record<string, string>;
};

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: ActionError };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const okVoid = (): ActionResult<void> => ({ ok: true, data: undefined });
export const fail = (
  code: ErrorCode,
  message: string,
  fieldErrors?: Record<string, string>,
): ActionResult<never> => ({ ok: false, error: { code, message, fieldErrors } });
