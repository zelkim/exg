export async function register() {
  // Only the Node.js server runs background work; skip the Edge runtime and builds.
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startReminderSchedule } = await import("./lib/reminder-schedule");
  startReminderSchedule();
}
