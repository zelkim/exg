import { fail, ok, type ActionResult } from "@/features/shared/result";
import { db, type Tx } from "@/lib/db";

// Lock waits can queue behind other events on the same group.
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

class Refusal extends Error {
  constructor(readonly result: ActionResult<never>) {
    super(result.ok ? "" : result.error.message);
  }
}

/** Inside `inTransaction`: rolls the transaction back and makes this failure its result. */
export const refuse = (...args: Parameters<typeof fail>): never => {
  throw new Refusal(fail(...args));
};

/** Runs `work` in a transaction; a `refuse(...)` inside rolls back and becomes the result. */
export async function inTransaction<T>(work: (tx: Tx) => Promise<T>): Promise<ActionResult<T>> {
  try {
    return ok(await db.$transaction(work, TX_OPTIONS));
  } catch (error) {
    if (error instanceof Refusal) return error.result;
    throw error;
  }
}
