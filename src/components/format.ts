import type { IsoDateTime, Pesos } from "@/features/shared/types";

/** Everyone using the app is in the Philippines; format dates there so server and browser agree. */
const TIME_ZONE = "Asia/Manila";

const pesoFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPesos(amount: Pesos): string {
  return pesoFormat.format(amount);
}

const manilaParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function parts(date: Date) {
  const map = Object.fromEntries(manilaParts.formatToParts(date).map((p) => [p.type, p.value]));
  return { y: +map.year, m: +map.month, d: +map.day, hour: +map.hour, minute: +map.minute };
}

/** True when the stored time is midnight in Manila, which is how a date with no time is saved. */
function isDateOnly(date: Date) {
  const { hour, minute } = parts(date);
  return hour === 0 && minute === 0;
}

/** "Thu, Dec 24" or "Thu, Dec 24, 7:00 PM". */
export function formatEventDate(iso: IsoDateTime): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(isDateOnly(date) ? {} : { hour: "numeric", minute: "2-digit" }),
  }).format(date);
}

/** "Dec 5". */
export function formatShortDate(iso: IsoDateTime): string {
  return new Intl.DateTimeFormat("en-PH", { timeZone: TIME_ZONE, month: "short", day: "numeric" }).format(
    new Date(iso),
  );
}

/** Whole calendar days from `now` to `iso`, counted in Manila. Negative once it has passed. */
export function daysUntil(iso: IsoDateTime, now: number): number {
  const a = parts(new Date(now));
  const b = parts(new Date(iso));
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
}

/** "Today", "Tomorrow", "In 16 days", or null once the day has passed. */
export function countdownLabel(iso: IsoDateTime, now: number): string | null {
  const days = daysUntil(iso, now);
  if (days < 0) return null;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

/** "just now", "2 days ago". */
export function relativeTime(iso: IsoDateTime, now: number): string {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "an hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/** Converts a date ("2026-12-24") and optional time ("19:00") entered in Manila to an ISO timestamp. */
export function manilaToIso(date: string, time?: string): IsoDateTime {
  return new Date(`${date}T${time || "00:00"}:00+08:00`).toISOString();
}

/** The inverse of manilaToIso, for pre-filling inputs. */
export function isoToManilaInputs(iso: IsoDateTime): { date: string; time: string } {
  const date = new Date(iso);
  const { y, m, d, hour, minute } = parts(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${y}-${pad(m)}-${pad(d)}`,
    time: isDateOnly(date) ? "" : `${pad(hour)}:${pad(minute)}`,
  };
}

/** "1 person", "3 people". */
export function people(count: number): string {
  return count === 1 ? "1 person" : `${count} people`;
}

/** Only app-relative paths are allowed as a post-sign-in destination. */
export function safeReturnTo(value: string | string[] | undefined): string | undefined {
  const path = Array.isArray(value) ? value[0] : value;
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return undefined;
  return path;
}

/** The request's clock, read once per server render and passed down so every countdown agrees. */
export function requestTime(): number {
  return Date.now();
}

/**
 * The text for an item's outbound link. Items from search link to the store's
 * own page when we found it and to Google's page for the product otherwise, so
 * the label says which one it is.
 */
export function storeLinkLabel(url: string, merchant: string | null): string {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "View item";
  }
  if (/(^|\.)google\.[a-z.]+$/.test(host) && !/^google( store)?$/i.test(merchant ?? "")) return "Find on Google";
  return `View at ${merchant ?? host}`;
}
