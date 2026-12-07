import { sendDueReminders } from "@/features/notifications/service";

const HOUR = 60 * 60 * 1000;
const globalForSchedule = globalThis as unknown as { __exgReminderTimer?: NodeJS.Timeout };

async function runOnce() {
  try {
    const sent = await sendDueReminders();
    if (sent > 0) console.log(`[reminders] sent ${sent} reminder email(s)`);
  } catch (error) {
    console.error("[reminders] check failed", error);
  }
}

/**
 * Hourly in-process check. The email log makes it idempotent, so running in
 * more than one process, or restarting, never double-sends.
 */
export function startReminderSchedule() {
  if (globalForSchedule.__exgReminderTimer) return;
  setTimeout(runOnce, 30_000).unref();
  globalForSchedule.__exgReminderTimer = setInterval(runOnce, HOUR);
  globalForSchedule.__exgReminderTimer.unref();
}
