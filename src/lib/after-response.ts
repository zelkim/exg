import { after } from "next/server";

/**
 * Runs slow follow-up work (bulk emails) once the response has been sent, so
 * the action that triggered it returns straight away. Outside a request
 * (tests, scripts) there is no response to wait for, so the work runs inline.
 */
export async function afterResponse(task: () => Promise<void>): Promise<void> {
  if (process.env.NODE_ENV === "test") return task();
  try {
    after(task);
  } catch {
    await task();
  }
}
