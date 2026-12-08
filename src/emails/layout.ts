/**
 * The shell shared by every email, written to read like a note from a person
 * rather than a newsletter: a greeting, a few short paragraphs, one plain link
 * and a sign-off, on a white page with no card, banner or big button.
 *
 * Gmail sorts mail into Primary or Promotions mostly by how it looks. Brand
 * headers, tinted backgrounds, boxed layouts, pill buttons, hidden preview
 * text and exclamation-mark subjects all read as marketing, so keep them out.
 */
export type RenderedEmail = { subject: string; html: string; text: string };

export const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function renderEmail(options: {
  subject: string;
  /** The recipient's name for "Hi …,". Without one it reads "Hi,". */
  greeting?: string | null;
  /** Paragraphs of plain text; escaped for HTML. */
  paragraphs: string[];
  action: { label: string; url: string };
  footer?: string;
}): RenderedEmail {
  const { subject, paragraphs, action } = options;
  const hello = options.greeting?.trim() ? `Hi ${options.greeting.trim()},` : "Hi,";
  const footer = options.footer ?? "You’re getting this because you’re in a gift exchange on Monitoa.";

  const p = (text: string, style = "margin:0 0 16px;") => `<p style="${style}">${text}</p>`;
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#1f2a24;">
<div style="max-width:560px;">
${p(escapeHtml(hello))}
${paragraphs.map((text) => p(escapeHtml(text))).join("\n")}
${p(`<a href="${escapeHtml(action.url)}" style="color:#1e5b43;font-weight:600;">${escapeHtml(action.label)}</a>`)}
${p("Monitoa")}
${p(escapeHtml(footer), "margin:24px 0 0;font-size:13px;color:#5b655f;")}
</div>
</body>
</html>`;

  const text = [hello, "", ...paragraphs.flatMap((t) => [t, ""]), `${action.label}: ${action.url}`, "", "Monitoa", "", footer].join("\n");

  return { subject, html, text };
}
