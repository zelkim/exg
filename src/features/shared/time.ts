/** Everyone using the app is in the Philippines; dates are counted there so server and browser agree. */
export const TIME_ZONE = "Asia/Manila";

/** Manila is UTC+8 all year (no daylight saving). */
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Midnight in Manila at the start of the calendar day that `date` falls on there. */
export function manilaStartOfDay(date: Date): Date {
  const shifted = new Date(date.getTime() + MANILA_OFFSET_MS);
  const midnightShifted = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
  return new Date(midnightShifted - MANILA_OFFSET_MS);
}
