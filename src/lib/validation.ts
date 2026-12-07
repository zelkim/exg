import type { z } from "zod";
import { fail, type ActionResult } from "@/features/shared/result";

/** First message per top-level field, for ActionError.fieldErrors. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export function validationFailure(error: z.ZodError): ActionResult<never> {
  return fail("VALIDATION", error.issues[0]?.message ?? "Check the form and try again.", fieldErrorsOf(error));
}
