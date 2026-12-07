"use client";

import "./globals.css";

/** Replaces the root layout when it fails, so it brings its own document. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong · Secret Santa</title>
        <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center gap-4 px-5 text-center">
          <h1 className="text-title font-semibold text-ink">Something went wrong</h1>
          <p className="text-body text-ink-2">The app didn’t load. Check your connection and try again.</p>
          <button
            type="button"
            onClick={retry}
            className="min-h-[50px] w-full rounded-control bg-accent px-5 text-headline text-on-accent"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
