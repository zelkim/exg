import { Resend } from "resend";
import { env } from "./env";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

/** Emails captured instead of sent while running under Vitest. */
export const testOutbox: EmailMessage[] = [];

let resend: Resend | null = null;

// Resend only accepts a few requests per second, and invites or "names are
// drawn" emails arrive in bursts. One queue per process spaces sends out, and
// a rate-limited send is retried rather than lost.
const SPACING_MS = 600;
const MAX_ATTEMPTS = 4;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let queue: Promise<unknown> = Promise.resolve();
let lastSentAt = 0;

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastSentAt + SPACING_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await task();
    } finally {
      lastSentAt = Date.now();
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

/**
 * Sends through Resend when RESEND_API_KEY is set. Otherwise prints the whole
 * message (links included) to the server console so local sign-in still works.
 * Throws when the provider rejects the message.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  if (process.env.NODE_ENV === "test") {
    testOutbox.push(message);
    return;
  }

  const apiKey = env.resendApiKey;
  if (!apiKey) {
    console.log(
      [
        `[email] ──────────────────────────────────────────────`,
        `[email] To:      ${message.to}`,
        `[email] Subject: ${message.subject}`,
        `[email]`,
        ...message.text.split("\n").map((line) => `[email] ${line}`),
        `[email] ──────────────────────────────────────────────`,
      ].join("\n"),
    );
    return;
  }

  const client = (resend ??= new Resend(apiKey));
  for (let attempt = 1; ; attempt++) {
    const { error } = await enqueue(() =>
      client.emails.send({
        from: env.emailFrom,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    );
    if (!error) return;
    const rateLimited = error.name === "rate_limit_exceeded";
    if (!rateLimited || attempt >= MAX_ATTEMPTS) throw new Error(`Resend rejected the email: ${error.message}`);
    await sleep(1000 * attempt);
  }
}

export const emailsPrintedToConsole = () => !env.resendApiKey;
