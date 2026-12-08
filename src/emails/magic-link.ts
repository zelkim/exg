import { renderEmail } from "./layout";

export function magicLinkEmail(input: { url: string }) {
  return renderEmail({
    subject: "Your Monitoa sign-in link",
    paragraphs: [
      "Here’s your link to sign in to Monitoa. It works once and expires in 15 minutes.",
      "If you didn’t ask for this, you can ignore this email.",
    ],
    action: { label: "Sign in to Monitoa", url: input.url },
    footer: "You’re getting this because someone asked to sign in with this email address.",
  });
}
