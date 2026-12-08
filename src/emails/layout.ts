/** Minimal inline-styled shell shared by every email. */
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
  preheader: string;
  heading: string;
  /** Paragraphs of plain text; escaped for HTML. */
  paragraphs: string[];
  action: { label: string; url: string };
  footer?: string;
}): RenderedEmail {
  const { subject, preheader, heading, paragraphs, action } = options;
  const footer = options.footer ?? "You are getting this because someone added you to a gift exchange on Monitoa.";

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f2ea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2a24;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f2ea;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px;">
<tr><td>
<p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#1e5b43;font-weight:600;">Monitoa</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#1f2a24;">${escapeHtml(heading)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;">${escapeHtml(p)}</p>`).join("\n")}
<p style="margin:24px 0;"><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#a3243b;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:12px 22px;border-radius:999px;">${escapeHtml(action.label)}</a></p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#5b655f;">Or paste this link into your browser:<br><a href="${escapeHtml(action.url)}" style="color:#1e5b43;word-break:break-all;">${escapeHtml(action.url)}</a></p>
</td></tr>
</table>
<p style="margin:16px 0 0;font-size:12px;color:#5b655f;max-width:480px;">${escapeHtml(footer)}</p>
</td></tr>
</table>
</body>
</html>`;

  const text = [heading, "", ...paragraphs.flatMap((p) => [p, ""]), `${action.label}: ${action.url}`, "", footer].join("\n");

  return { subject, html, text };
}
