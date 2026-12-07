import { renderEmail } from "./layout";

export function magicLinkEmail(input: { url: string }) {
  return renderEmail({
    subject: "Your sign-in link",
    preheader: "Tap the link to sign in. It expires in 15 minutes.",
    heading: "Sign in to Secret Santa",
    paragraphs: ["Tap the button below to sign in. The link works once and expires in 15 minutes.", "If you did not ask for this, you can ignore this email."],
    action: { label: "Sign in", url: input.url },
    footer: "You are getting this because someone asked to sign in with this email address.",
  });
}
